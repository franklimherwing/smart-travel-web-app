import { useEffect, useRef, useState } from 'react';
import { categoryLabel, type PlaceCategory } from '../../data/categories';
import { TravelIcon, categoryIcon } from '../TravelIcon';

export const mapCategories:PlaceCategory[]=['history','food','stories','facts','nature'];

export function MapCategories({selected,onChange,language}:{selected:PlaceCategory[];onChange:(next:PlaceCategory[])=>void;language:string}){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLElement>(null),toggle=useRef<HTMLButtonElement>(null);
  const es=language==='es',all=selected.length===mapCategories.length;
  useEffect(()=>{
    if(!open)return;
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
  },[open]);
  return <aside ref={root} className="category-rail" aria-label={es?'Filtros del mapa':'Map filters'}>
    <button ref={toggle} className={all?'active':''} aria-controls="map-category-options" aria-expanded={open} aria-label={es?'Filtros de categorías':'Category filters'} onClick={()=>setOpen(!open)}><TravelIcon name="all"/><small>{all?(es?'Todo':'All'):selected.length}</small></button>
    {open&&<div id="map-category-options" className="map-category-options" role="group" aria-label={es?'Categorías':'Categories'}>
      <label><input type="checkbox" checked={all} onChange={()=>onChange(all?[]:mapCategories)}/><b>{es?'Todo':'All'}</b></label>
      {mapCategories.map(c=><label key={c}><input type="checkbox" checked={selected.includes(c)} onChange={()=>onChange(selected.includes(c)?selected.filter(v=>v!==c):[...selected,c])}/><TravelIcon name={categoryIcon(c)}/>{categoryLabel(c,language)}</label>)}
      <button type="button" className="category-done" onClick={()=>{setOpen(false);toggle.current?.focus()}}>{es?'Listo':'Done'}</button>
    </div>}
  </aside>;
}
