import rules from './data/content-policy.json';
import {Group,Vector3} from 'three';

/** Resolve curated captions before they are drawn into the stadium display. */
export function approvedCaption(value:string){
  const fold=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase();
  const caption = fold(value);
  for (let start = 0; start < caption.length; start++) {
    let hash = 2166136261;
    for (let end = start; end < Math.min(start + 6, caption.length); end++) {
      hash = Math.imul(hash ^ caption.charCodeAt(end), 16777619) >>> 0;
      if (rules.blockedCaptionHashes.includes(hash)) return 'BERNABÉU';
    }
  }
  return value;
}
/** Local coordinates for future authored scenes. Each child scene owns its interior layout. */
export function createExpansionAnchors(){
  const anchors=new Group();anchors.name='Reserved exhibit entrances';
  const entries:Record<string,[number,number,number]>={
    museum:[-82,8,0],shop:[-82,.96,-22],media:[-82,.96,22],dressing:[-82,.96,0],
    tunnel:[-46,1,0],vip:[-82,25.22,0],skywalk:[-46,64,34],pitchStorage:[-37,-12,0],
    roofDrive:[48,56,0],pitchTray:[0,.16,0],serviceLift:[-36,-4,0],turfNursery:[-37,-15,0],
    engineeringSection:[0,14,0],explodedView:[0,36,0],multiUseFloor:[0,.16,0],engineeringTour:[-91,.96,8],engineeringConsole:[-89,.96,8],
    matchday:[0,.16,0],tour:[-100,.96,-32],turnstile:[-97,.96,-32],concourse:[-90,.96,0],lift:[-90,.96,37],upperAccess:[-95.7,45.2,32],warmup:[-35,.16,-18],bench:[-41,.16,-12],penaltySpot:[0,.16,41.5],tifo:[75,25,0],flags:[39,.16,54],endExit:[-103,.96,-32]
  };
  for(const [name,point] of Object.entries(entries)){
    const anchor=new Group();anchor.name=name;anchor.position.copy(new Vector3(...point));anchors.add(anchor);
  }
  return anchors;
}
