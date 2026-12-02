import { useEffect, useState } from 'react';

type Departure = { id: string; label: string; at: string; zone: string; place: string; backup: string };
const departures: Departure[] = [
  { id: 'nightjet', label: 'Venice → Vienna Nightjet 40236', at: '2026-12-16T21:05:00+01:00', zone: 'Europe/Rome', place: 'Venezia Santa Lucia', backup: 'Retrieve luggage and arrive at the platform early.' },
  { id: 'flixbus', label: 'Vienna → Munich FlixBus', at: '2026-12-18T07:05:00+01:00', zone: 'Europe/Vienna', place: 'Vienna Erdberg', backup: 'Plan A: U1/U3 metro. Plan B: taxi or Uber.' },
  { id: 'munich-flight', label: 'Munich → Barcelona flight', at: '2026-12-20T09:45:00+01:00', zone: 'Europe/Berlin', place: 'Munich Airport (terminal to verify)', backup: 'Plan A: S1/S8 train. Plan B: taxi or Uber.' },
  { id: 'vueling', label: 'Vueling VY1170 → Porto', at: '2026-12-21T07:10:00+01:00', zone: 'Europe/Madrid', place: 'Barcelona Airport (terminal to verify)', backup: 'Plan A: overnight Aerobús. Plan B: taxi or Uber.' },
];
const pad = (n: number) => String(n).padStart(2, '0');
const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
function calendarFile(d: Departure) {
  const start = new Date(d.at).getTime();
  const end = start + 60 * 60_000;
  const body = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Smart Travel//Trip Reminders//EN','BEGIN:VEVENT',
    'UID:smarttravel-'+d.id+'-2026@local','DTSTAMP:'+icsDate(new Date().toISOString()),
    'DTSTART:'+icsDate(new Date(start).toISOString()),'DTEND:'+icsDate(new Date(end).toISOString()),
    'SUMMARY:'+escapeIcs(d.label),'LOCATION:'+escapeIcs(d.place),
    'DESCRIPTION:'+escapeIcs(d.backup+' Verify ticket, terminal and timetable.'),
    'BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:Prepare to depart','END:VALARM',
    'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Departure approaching','END:VALARM',
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href=url; link.download=d.id+'.ics'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function TripReminders({ onClose }: { onClose: () => void }) {
  const [now,setNow] = useState(()=>Date.now());
  useEffect(()=>{ const timer=window.setInterval(()=>setNow(Date.now()),30_000); return ()=>window.clearInterval(timer); },[]);
  return <section role="dialog" aria-modal="true" aria-label="Trip departure reminders" style={{position:'fixed',inset:'auto 12px 12px',zIndex:1500,maxHeight:'75dvh',overflowY:'auto',background:'var(--surface, #fff)',color:'var(--text, #17212b)',padding:18,borderRadius:18,boxShadow:'0 6px 40px #0006'}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><h2 style={{margin:0}}>⌚ Trip departures</h2><button onClick={onClose} aria-label="Close reminders">✕</button></header>
    <p>Save each departure to your phone calendar for alerts that can reach your Apple Watch when configured. Times below are local to each city.</p>
    {departures.map(d=>{ const mins=Math.ceil((new Date(d.at).getTime()-now)/60_000); const time=new Intl.DateTimeFormat('en-US',{timeZone:d.zone,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(d.at)); return <article key={d.id} style={{borderTop:'1px solid #8885',padding:'12px 0'}}>
      <strong>{d.label}</strong><div>{time} · {d.place}</div>
      <small>{mins>0?(mins<1440?pad(Math.floor(mins/60))+'h '+pad(mins%60)+'m until departure':'Upcoming departure'):'Departure time passed'}</small>
      <p style={{margin:'6px 0'}}>{d.backup}</p>
      <button onClick={()=>calendarFile(d)}>Add calendar reminders</button>
    </article>})}
    <small>Calendar import depends on your device and calendar app. Verify alerts after importing. Browser GPS and background alerts are not guaranteed; use your phone alarm for critical departures.</small>
  </section>;
}
