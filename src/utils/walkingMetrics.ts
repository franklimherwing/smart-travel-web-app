export type WalkingMetric={meters:number;seconds:number};
export function tableMetrics(ids:string[],payload:unknown):Record<string,WalkingMetric>{
 const table=payload as {code?:string;distances?:unknown[][];durations?:unknown[][]};
 if(table?.code!=='Ok'||!Array.isArray(table.distances?.[0])||!Array.isArray(table.durations?.[0]))throw Error('Missing distance table');
 const distances=table.distances[0],durations=table.durations[0],result:Record<string,WalkingMetric>={};
 // The request only includes POIs as destinations, in the same order as ids.
 ids.forEach((id,i)=>{const meters=distances[i],seconds=durations[i];if(typeof meters==='number'&&Number.isFinite(meters)&&meters>=0&&typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=0)result[id]={meters,seconds}});
 return result;
}
export const ROUTE_FALLBACK_LIMIT=6;
