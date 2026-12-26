(function(root){
'use strict';
const modes=['distance','regional','region_distance','fixed','segment','dynamic'];
const kinds=['oneway','return','multi','rtw'];
const cabins=['eco','biz','first','prem_eco'];
function active(p,date){return (!p.from||date>=p.from)&&(!p.until||date<=p.until)&&p.status!=='retired'}
function ruleCheck(p,trip){
  const errors=[],r=p.rules?.[trip.kind];
  if(!r)return ['此票種規則尚未完整建模'];
  for(const [k,limit] of Object.entries(r)){
    const f={maxSegments:'segments',maxStops:'stops',maxOpens:'opens'}[k];
    if(f&&(!Number.isInteger(trip[f])||trip[f]<0||trip[f]>limit))errors.push(f+' 須介於 0 與 '+limit);
  }
  if(Number.isInteger(r.maxStopsAndOpens)&&trip.stops+trip.opens>r.maxStopsAndOpens)errors.push('中停與開口合計超過 '+r.maxStopsAndOpens);
  if(Number.isInteger(r.maxSegmentsIncludingOpens)&&trip.segments+trip.opens>r.maxSegmentsIncludingOpens)errors.push('航段與開口合計超過 '+r.maxSegmentsIncludingOpens);
  return errors;
}
function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const d=new Date(date+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date;
}
function quote(p,trip,date){
  if(!p||!validDate(date)||!kinds.includes(trip?.kind)||!cabins.includes(trip?.cabin)||
     !Number.isInteger(trip.segments)||trip.segments<1||!Number.isInteger(trip.stops)||trip.stops<0||
     !Number.isInteger(trip.opens)||trip.opens<0||
     (['return','rtw'].includes(trip.kind)&&trip.segments<2)||trip.stops>trip.segments-1)
    return {status:'invalid',errors:['開票日期、行程類型、艙等、航段或停留數量無效']};
  if(!active(p,date))return {status:'unavailable',reason:'不適用於所選開票日'};
  if(!modes.includes(p.mode))return {status:'pending'};
  if(p.routeCategory&&trip.routeCategory!==p.routeCategory)return {status:'lookup_required',reason:'請選擇對應航線分類'};
  if(p.allowedCabins&&!p.allowedCabins.includes(trip.cabin))return {status:'invalid',errors:['此票種不支援所選艙等']};
  const errors=ruleCheck(p,trip);
  if(p.rules?.[trip.kind]&&errors.length)return {status:'invalid',errors};
  if(p.status!=='verified')return {status:p.status,errors,reason:'尚無完整核實價格，請查官方'};
  if(errors.length)return {status:'lookup_required',errors,reason:'未完整建模，不提供估算'};
  let miles=null;
  if(p.mode==='fixed')miles=p.prices?.[trip.cabin];
  if(p.mode==='distance'&&Number.isFinite(trip.distance)&&trip.distance>0)miles=p.bands?.find(b=>(b.max===null||trip.distance<=b.max))?.[trip.cabin];
  if(p.mode==='regional')miles=p.prices?.[p.routeCategory||trip.originRegion]?.[p.routeCategory||trip.destinationRegion]?.[trip.kind]?.[trip.cabin];
  if(p.mode==='region_distance'&&Number.isFinite(trip.distance)&&trip.distance>0)miles=p.prices?.[trip.originRegion]?.[trip.destinationRegion]?.find(b=>(b.max===null||trip.distance<=b.max))?.[trip.cabin];
  if(Number.isFinite(miles)&&miles>0&&p.stopoverFeePoints&&trip.stops>0){
    if(!trip.stopoverCountry||!Number.isFinite(trip.stopoverHours))return {status:'lookup_required',reason:'請補充中停國家與停留時數'};
    if(['CA','US','CN'].includes(trip.stopoverCountry)||trip.stopoverHours<=24||trip.stopoverHours>45*24)return {status:'invalid',errors:['中停國家或時長不符合規定']};
    if(!p.stopoverCountries?.includes(trip.stopoverCountry))return {status:'lookup_required',reason:'此中停國家尚未建模，須官方核對'};
    miles+=p.stopoverFeePoints*trip.stops;
  }
  return Number.isFinite(miles)&&miles>0?{status:'estimate',miles}:{status:'lookup_required'};
}
const api={active,ruleCheck,quote,modes};if(typeof module!=='undefined')module.exports=api;else root.AwardEngine=api;
})(globalThis);
