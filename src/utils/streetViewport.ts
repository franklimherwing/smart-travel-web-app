// Home's visible viewport is independent of the three-mile discovery radius.
// A GPS watch update must not fight the user's own pan or pinch.
export const STREET_ZOOM=15;
export type ViewFocusState={key:number|null;gps:boolean};
export function streetFocus(previous:ViewFocusState,key:number,gps:boolean){
 return {focus:previous.key!==key||(!previous.gps&&gps),state:{key,gps}};
}
