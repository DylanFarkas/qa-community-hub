import { config } from "zod";
import es from "zod/v4/locales/es.js";

// Mensajes en español para las reglas que no definan uno propio.
// Importar siempre desde aquí y no desde "zod".
config(es());

export * as z from "@/lib/zod-used";
