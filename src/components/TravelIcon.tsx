export type IconName = 'locate'|'home'|'camera'|'speaker'|'headphones'|'voice'|'search'|'pin'|'calendar'|'clock'|'shuffle'|'history'|'food'|'book'|'chart'|'nature'|'all'|'star'|'left'|'right'|'external'|'spark'|'close'|'more'|'pause'|'play'|'stop'|'loading'|'mic'|'info'|'like'|'moon'|'child'|'map'|'chevron'|'settings'|'download'|'language';
const paths:Record<IconName,string> = {
  locate:'M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  home:'M3 10l9-7 9 7v11h-6v-7H9v7H3z',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
  chevron:'M9 5l7 7-7 7',
  settings:'M4 7h16 M4 17h16 M9 4v6 M15 14v6',
  download:'M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4',
  language:'M3 5h13 M9 3v2 M5 9c2 4 5 6 9 8 M13 5c-1 6-5 10-10 13 M14 21l4-10 4 10 M16 17h4',
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  speaker:'M3 9h5l5-4v14l-5-4H3z M16 9a5 5 0 0 1 0 6 M19 6a9 9 0 0 1 0 12',
  headphones:'M3 13v-2a9 9 0 0 1 18 0v2 M3 13h3v7H4a1 1 0 0 1-1-1z M21 13h-3v7h2a1 1 0 0 0 1-1z',
  voice:'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M2 21v-2a8 5 0 0 1 16 0v2 M17 6a4 4 0 0 1 0 5 M20 4a7 7 0 0 1 0 9',
  search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z M15 15l5 5',
  pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 7v5l3 2',
  shuffle:'M3 6h3c5 0 7 12 12 12h3 M18 15l3 3-3 3 M3 18h3c2 0 3-2 4-4 M14 9c1-2 2-3 4-3h3 M18 3l3 3-3 3',
  history:'M3 8l9-5 9 5z M3 21h18 M4 18h16 M6 9v9 M10 9v9 M14 9v9 M18 9v9',
  food:'M3 13h18a9 7 0 0 1-18 0Z M8 10c-3-3 3-4 0-7 M12 10c-3-3 3-4 0-7 M16 10c-3-3 3-4 0-7',
  book:'M12 6C9 3 6 4 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3 0-6-1-9 2z M12 6v14',
  chart:'M3 21h18 M5 19v-7h4v7 M10 19V8h4v11 M15 19V4h4v15',
  nature:'M5 19C1 13 8 3 20 4c1 12-9 19-15 15Z M3 21l10-10',
  all:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  star:'m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9Z',
  left:'M20 12H4 M10 6l-6 6 6 6',
  right:'M4 12h16 M14 6l6 6-6 6',
  external:'M4 20 20 4 M9 4h11v11',
  spark:'M12 2c1.4 5.8 4.2 8.6 10 10-5.8 1.4-8.6 4.2-10 10-1.4-5.8-4.2-8.6-10-10 5.8-1.4 8.6-4.2 10-10Z',
  close:'m6 6 12 12M18 6 6 18',
  more:'M5 12h.01M12 12h.01M19 12h.01',
  pause:'M8 5v14M16 5v14',
  play:'m7 4 13 8-13 8Z',
  stop:'M6 6h12v12H6z',
  loading:'M12 3a9 9 0 1 1-9 9',
  mic:'M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0Z M5 10a7 7 0 0 0 14 0 M12 17v4 M9 21h6',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 11v6 M12 7h.01',
  moon:'M20 15.2A8.4 8.4 0 0 1 8.8 4 9 9 0 1 0 20 15.2Z',
  child:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M5 10l7 3 7-3 M12 13v4 M12 17l-4 5 M12 17l4 5',
  like:'M7 10v10H3V10z M7 11l4-8c3 0 3 2 2 6h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7',
};
export function TravelIcon({name,solid=false,reversed=false}:{name:IconName;solid?:boolean;reversed?:boolean}) {
  return <svg className="travel-icon" width="22" height="22" viewBox="0 0 24 24" fill={solid?'currentColor':'none'} stroke="currentColor" strokeWidth={name==='more'?'3.5':'1.8'} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path transform={reversed?'rotate(180 12 12)':undefined} d={paths[name]}/></svg>;
}

export const categoryIcon = (category:string):IconName =>
  ({history:'history',food:'food',stories:'book',facts:'chart',nature:'nature'} as Record<string,IconName>)[category] ?? 'pin';
