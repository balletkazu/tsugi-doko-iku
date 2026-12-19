const sheet='travel-fixtures';

export const travelFixtureArt={
  [sheet]:[[7,29,121,119],[7,13,119,91],[9,14,118,120],[7,22,118,120]]
};

export const travelFixtureModels={
  'rolled-map-stand':{sheet,art:0,name:'地図を広げた旅支度台',inside:true,w:2,h:1,scale:1.36,
    pose:'read',line:'地図を広げ、次の旅で立ち寄りたい場所を眺めた。'},
  'postcard-display-rail':{sheet,art:1,name:'旅の絵はがき飾り',inside:true,w:2,h:1,scale:1.34,wall:true},
  'rain-chain-barrel':{sheet,art:2,name:'雨だれを受ける木桶',outside:true,w:1,h:1,scale:1.10,
    pose:'look',line:'庭の木桶に、鎖からしずくが落ちる音を聴いた。'},
  'herb-waymarker-planter':{sheet,art:3,name:'道しるべの草花鉢',outside:true,w:1,h:1,scale:.88,
    pose:'look',line:'道しるべの足元に、小さな花が咲いていた。'}
};
