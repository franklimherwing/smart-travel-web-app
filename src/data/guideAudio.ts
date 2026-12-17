// Generated from existing source-attributed English guide stories.
const files:Record<string,string>={"53237619":"/audio/53237619.mp3","f2b25301":"/audio/f2b25301.mp3","7ab13d7f":"/audio/7ab13d7f.mp3","4f4226a5":"/audio/4f4226a5.mp3","4289708f":"/audio/4289708f.mp3","2058a025":"/audio/2058a025.mp3","fa766196":"/audio/fa766196.mp3","1f59d070":"/audio/1f59d070.mp3"};
export function recordedGuide(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return files[(h>>>0).toString(16)]}
