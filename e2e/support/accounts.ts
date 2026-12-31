import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/database.types";

process.loadEnvFile(".env.local");

type Enums = Database["public"]["Enums"];

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name} en .env.local`);
  return value;
}

async function startSession(email: string, password: string) {
  const cookies = new Map<string, string>();
  const client = createServerClient<Database>(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookies: {
        getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
        setAll: (changes) => {
          for (const { name, value } of changes) cookies.set(name, value);
        },
      },
    },
  );
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { client, cookies };
}

/**
 * Cuentas temporales para una prueba. Se crean en el proyecto real de
 * Supabase, con correos que no existen, y solo se borran las de esta prueba.
 */
export class TestAccounts {
  readonly password = `Prueba#1${randomUUID().slice(0, 8)}`;
  private readonly emails = new Set<string>();
  private readonly tags = new Set<string>();
  private readonly categories = new Set<string>();
  private readonly sessions = new Map<string, ReturnType<typeof startSession>>();
  private readonly admin = createClient<Database>(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("SUPABASE_SECRET_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  /** Correo para registrar desde la pantalla. */
  newEmail(): string {
    const email = `e2e-${randomUUID()}@prueba.invalid`;
    this.emails.add(email);
    return email;
  }

  /** Etiqueta que nadie más usa, para poder borrarla al terminar. */
  newTag(): string {
    const tag = `e2e-${randomUUID().slice(0, 13)}`;
    this.tags.add(tag);
    return tag;
  }

  /** Nombre de categoría que nadie más usa, para borrarla al terminar. */
  newCategory(): string {
    const name = `Prueba ${randomUUID().slice(0, 13)}`;
    this.categories.add(name);
    return name;
  }

  async create(
    fullName: string,
    account: { status: Enums["user_status"]; role?: Enums["user_role"] },
  ): Promise<string> {
    const email = this.newEmail();
    const { data, error } = await this.admin.auth.admin.createUser({
      email,
      password: this.password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    await this.updateProfile(data.user.id, account);
    return email;
  }

  async usernameOf(email: string): Promise<string> {
    const [user] = await this.findUsers([email]);
    const { data, error } = await this.admin
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .single();
    if (error) throw error;
    return data.username;
  }

  async setStatus(email: string, status: Enums["user_status"]) {
    const [user] = await this.findUsers([email]);
    if (!user) throw new Error(`No existe la cuenta ${email}`);
    await this.updateProfile(user.id, { status });
  }

  /**
   * Sesión de esa persona: sus cookies para el navegador y una conexión con
   * sus permisos. Se reutiliza, porque Supabase limita los inicios de sesión.
   */
  sessionFor(email: string) {
    let session = this.sessions.get(email);
    if (!session) {
      session = startSession(email, this.password);
      this.sessions.set(email, session);
    }
    return session;
  }

  /** Publica como esa persona, sin pasar por la pantalla. Devuelve el id. */
  async createPost(
    email: string,
    post: {
      title: string;
      body?: string;
      kind?: Enums["post_kind"];
      category?: string;
      tags?: string[];
    },
  ): Promise<number> {
    const { client } = await this.sessionFor(email);
    const category = await client
      .from("categories")
      .select("id")
      .eq("name", post.category ?? "Consultas QA")
      .single();
    if (category.error) throw category.error;
    const { data, error } = await client.rpc("create_post", {
      kind: post.kind ?? "question",
      title: post.title,
      body: post.body ?? "Contenido de prueba.",
      category_id: category.data.id,
      tags: post.tags,
    });
    if (error) throw error;
    return data;
  }

  /** Publica varias, una por una para que ese sea su orden. */
  async publish(
    email: string,
    titles: string[],
    kind?: Enums["post_kind"],
  ): Promise<number[]> {
    const ids: number[] = [];
    for (const title of titles) {
      ids.push(await this.createPost(email, { title, kind }));
    }
    return ids;
  }

  /** Responde como esa persona, sin pasar por la pantalla. Devuelve el id. */
  async reply(
    email: string,
    postId: number,
    body: string,
    parentId?: number,
  ): Promise<number> {
    const { client } = await this.sessionFor(email);
    const { data, error } = await client.rpc("create_reply", {
      post_id: postId,
      body,
      parent_id: parentId,
    });
    if (error) throw error;
    return data;
  }

  /** Archivos que esa persona tiene en el almacenamiento, publicados o no. */
  async filesOf(email: string): Promise<string[]> {
    const [user] = await this.findUsers([email]);
    return this.listFiles(user.id);
  }

  private async listFiles(userId: string): Promise<string[]> {
    const { data, error } = await this.admin.storage
      .from("attachments")
      .list(userId);
    if (error) throw error;
    return data.map(({ name }) => `${userId}/${name}`);
  }

  async deleteAll() {
    const users = await this.findUsers([...this.emails]);

    // Una cuenta con publicaciones o respuestas no se puede borrar.
    const authors = users.map(({ id }) => id).join();
    const own = await this.admin
      .from("posts")
      .select("id")
      .filter("author_id", "in", `(${authors})`);
    if (own.error) throw own.error;
    const posts = own.data.map(({ id }) => id).join();
    // De una vez: un mensaje no se puede borrar antes que sus comentarios.
    const replies = await this.admin
      .from("replies")
      .delete()
      .or(`author_id.in.(${authors}),post_id.in.(${posts})`);
    if (replies.error) throw replies.error;
    const deleted = await this.admin
      .from("posts")
      .delete()
      .filter("author_id", "in", `(${authors})`);
    if (deleted.error) throw deleted.error;

    for (const user of users) {
      const files = await this.listFiles(user.id);
      if (files.length > 0) {
        const removed = await this.admin.storage
          .from("attachments")
          .remove(files);
        if (removed.error) throw removed.error;
      }
      const { error } = await this.admin.auth.admin.deleteUser(user.id);
      if (error) throw error;
    }

    const tags = await this.admin
      .from("tags")
      .delete()
      .in("slug", [...this.tags]);
    if (tags.error) throw tags.error;

    const categories = await this.admin
      .from("categories")
      .delete()
      .in("name", [...this.categories]);
    if (categories.error) throw categories.error;
  }

  private async updateProfile(
    id: string,
    values: { status: Enums["user_status"]; role?: Enums["user_role"] },
  ) {
    const { error, count } = await this.admin
      .from("profiles")
      .update(values, { count: "exact" })
      .eq("id", id);
    if (error) throw error;
    if (count !== 1) throw new Error("No se encontró el perfil de prueba");
  }

  private async findUsers(emails: string[]) {
    const { data, error } = await this.admin.auth.admin.listUsers({
      perPage: 1000,
    });
    if (error) throw error;
    return data.users.filter(({ email }) => email && emails.includes(email));
  }
}
