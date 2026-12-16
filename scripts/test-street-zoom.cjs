const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
(async()=>{
 const {rolldown}=await import('rolldown');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'smarttravel-street-test-'));
 const bundle=await rolldown({input:{viewport:'src/utils/streetViewport.ts',metrics:'src/utils/walkingMetrics.ts',radius:'src/utils/mainScreen.ts'}});
 await bundle.write({dir,format:'cjs',entryFileNames:'[name].cjs',chunkFileNames:'[name]-[hash].cjs'});
 const {STREET_ZOOM,streetFocus}=require(path.join(dir,'viewport.cjs'));
 const {RADIUS_METRES}=require(path.join(dir,'radius.cjs'));
 const {tableMetrics,ROUTE_FALLBACK_LIMIT}=require(path.join(dir,'metrics.cjs'));
 assert.equal(STREET_ZOOM,15);assert.equal(RADIUS_METRES,4828.032);
 let state={key:null,gps:false};
 function decide(key,gps,expected){const next=streetFocus(state,key,gps);assert.equal(next.focus,expected);state=next.state}
 decide(0,false,true); // first load without a location
 decide(0,false,false); // user manually pans or pinches
 decide(0,true,true); // actual GPS fix arrives
 decide(0,true,false); // subsequent GPS fixes do not change manual viewport
 decide(1,true,true); // GPS button recenter
 decide(2,true,true); // Home button
 decide(3,false,true); // select another city, retain street zoom
 decide(4,false,true); // GPS denial, fallback keeps the selected city
 decide(5,true,true); // requested GPS fix arrives
 assert.deepEqual(tableMetrics(['near','far','unknown'],{code:'Ok',distances:[[120,900,null]],durations:[[90,540,null]]}),{near:{meters:120,seconds:90},far:{meters:900,seconds:540}});
 assert.throws(()=>tableMetrics(['a'],{code:'NotImplemented'}));assert.deepEqual(tableMetrics(['a'],{code:'Ok',distances:[[-1]],durations:[[20]]}),{});
 assert.equal(ROUTE_FALLBACK_LIMIT,6);
 console.log('PASS initial street zoom, GPS acquisition, GPS re-center, Home, selected-city fallback, manual zoom preservation, exact 3-mile discovery, metric parsing and bounded fallback.');
})().catch(err=>{console.error(err);process.exit(1)});
