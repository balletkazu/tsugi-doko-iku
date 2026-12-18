export const journeyModes=Object.freeze({
  walk:'徒歩',hike:'登山',cycle:'自転車',motorbike:'バイク',car:'車',train:'電車',
  shinkansen:'新幹線',bus:'路線バス',nightbus:'夜行バス',boat:'船',plane:'飛行機'
});

export const validJourneyMode=kind=>Object.hasOwn(journeyModes,kind)?kind:'';

export function journeyModeOptions(selected='',empty='手段を選ぶ'){
  return `<option value="">${empty}</option>${Object.entries(journeyModes).map(([kind,label])=>
    `<option value="${kind}" ${kind===selected?'selected':''}>${label}</option>`).join('')}`;
}
