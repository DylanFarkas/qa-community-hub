"use client";

import { useSyncExternalStore } from "react";
import HoloMosaic from "@/components/holo-mosaic";

const MOSAIC_ID = "access-mosaic";

/** Nombres con los que se anuncia el dibujo hecho por el procesador. */
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i;

let canDraw: boolean | undefined;

/** Sin tarjeta gráfica, dibujarlo con el procesador haría lenta la página. */
function checkGraphics() {
  if (canDraw === undefined) {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = info && gl?.getParameter(info.UNMASKED_RENDERER_WEBGL);
    canDraw = gl !== null && !SOFTWARE.test(String(renderer));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return canDraw;
}

const subscribe = () => () => {};

/** Adorno del ingreso, igual en los dos temas. Se mueve siempre, salvo que
    el equipo pida menos movimiento. */
export function AccessMosaic() {
  const isDrawn = useSyncExternalStore(subscribe, checkGraphics, () => true);

  return (
    <div
      id={MOSAIC_ID}
      aria-hidden
      className="relative isolate h-42 overflow-hidden bg-[#0a0a0a] max-lg:order-first lg:sticky lg:top-0 lg:h-dvh"
    >
      <div className="absolute inset-0">
        {isDrawn ? (
          <HoloMosaic color="#0a0a0a" saturation={0} />
        ) : (
          <div className="size-full bg-[linear-gradient(#0a0a0a_4px,transparent_4px),linear-gradient(90deg,#0a0a0a_4px,transparent_4px),radial-gradient(circle_at_30%_70%,#b0b0b0,#141414_75%)] bg-size-[52px_52px,52px_52px,100%_100%]" />
        )}
      </div>
      {/* Tiñe el plateado con el azul del banco; lo negro sigue negro. */}
      <div className="absolute inset-0 bg-[#2b95ff] mix-blend-multiply" />
    </div>
  );
}

/** Gira las piezas desde el centro, como si se hiciera clic ahí. */
export function flipMosaic() {
  const mosaic = document.getElementById(MOSAIC_ID);
  if (!mosaic) return;
  const { left, top, width, height } = mosaic.getBoundingClientRect();
  mosaic.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: left + width / 2,
      clientY: top + height / 2,
    }),
  );
}
