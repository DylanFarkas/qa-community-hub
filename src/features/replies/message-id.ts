/** Id del mensaje en la página; también sirve de enlace: "#reply-12". */
export function messageElementId(replyId: number): string {
  return `reply-${replyId}`;
}
