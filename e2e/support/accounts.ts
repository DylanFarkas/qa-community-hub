import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/database.types";

process.loadEnvFile(".env.local");

type Enums = Database["public"]["Enums"];

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name} en .env.local`);
  return value;
}

/**
 * Cuentas temporales para una prueba. Se crean en el proyecto real de
 * Supabase, con correos que no existen, y solo se borran las de esta prueba.
 */
export class TestAccounts {
  readonly password = `Prueba#${randomUUID().slice(0, 8)}`;
  private readonly emails = new Set<string>();
  private readonly tags = new Set<string>();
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

  async setStatus(email: string, status: Enums["user_status"]) {
    const [user] = await this.findUsers([email]);
    if (!user) throw new Error(`No existe la cuenta ${email}`);
    await this.updateProfile(user.id, { status });
  }

  /** Publica como esa persona, sin pasar por la pantalla. Devuelve los id. */
  async publish(email: string, titles: string[]): Promise<number[]> {
    const client = createClient<Database>(
      requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
      requiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const session = await client.auth.signInWithPassword({
      email,
      password: this.password,
    });
    if (session.error) throw session.error;
    const category = await client
      .from("categories")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .single();
    if (category.error) throw category.error;

    const ids: number[] = [];
    // Una por una, para que el orden de publicación sea el de la lista.
    for (const title of titles) {
      const { data, error } = await client.rpc("create_post", {
        kind: "question",
        title,
        body: "Contenido de prueba.",
        category_id: category.data.id,
      });
      if (error) throw error;
      ids.push(data);
    }
    return ids;
  }

  async deleteAll() {
    const users = await this.findUsers([...this.emails]);

    // Una cuenta con publicaciones no se puede borrar.
    const posts = await this.admin
      .from("posts")
      .delete()
      .in(
        "author_id",
        users.map(({ id }) => id),
      );
    if (posts.error) throw posts.error;

    for (const user of users) {
      const { error } = await this.admin.auth.admin.deleteUser(user.id);
      if (error) throw error;
    }

    const tags = await this.admin
      .from("tags")
      .delete()
      .in("slug", [...this.tags]);
    if (tags.error) throw tags.error;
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
