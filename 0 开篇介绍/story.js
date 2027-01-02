// 时间均为秒。按顺序调整每一幕的时长与该幕内各句的出现时间。
window.OPENING = {
  assets: {
    court:'court.webp', road:'road.webp', mourning:'mourning.webp',
    shop:'shop.webp', officer:'officer.webp',
    officerScene:'officer-variant-b.webp', handScene:'officer-variant-c.webp',
    inscription:'../2 僖王陵/2 前庭 前殿/碑文.jpeg',
    plan:'../3d建造/地宫平面图.jpg',
    section:'../3d建造/地宫剖面图.jpg',
    music:'../soundscape/court.wav', steps:'../2 僖王陵/音效/脚步声.mp3'
  },
  workshop:'../3d建造/enter%20workshop.html',
  map:'../1 地图页/map.html',
  title:'大明修墓志', subtitle:'明蜀王陵地宫漫游',
  shots:[
    {id:'court', duration:5.8, lines:[[.55,'大明 · 宣德九年'],[2.65,'蜀王朱友壎，风疾复发。']]},
    {id:'road', duration:6.1, lines:[[.46,'天子遣御医赴蜀。'],[3.18,'医者未至，蜀王已薨。']]},
    {id:'mourning', duration:5.9, lines:[[.42,'帝闻之震悼，辍朝三日。'],[2.93,'赐谥曰僖，命有司治丧葬。']]},
    {id:'stone',duration:4,lines:[[.65,'既行，而讣音至矣。'],[1.8,'《大明蜀僖王圹志》']]},
    {id:'title',duration:7,lines:[]}
  ],
  timing:{filmRate:1.8, character:.055, unroll:.84, fade:.85, defeat:1.2},
  // 第三个字段只用于演出，可选 steps、scroll、choice。
  dialogue:[
    ['旁白','蜀王薨逝的消息传来不久，官府便开始征调营陵的匠人。今日，一名官差找到了我。'],
    ['官差','你就是这里的匠人？','steps'],
    ['我','是。大人找我有事？'],
    ['官差','奉命营建蜀王陵。图样已经备好，你先看看。'],
    ['旁白','官差将图纸放在桌上。','scroll'],
    ['我','我低头细看。门殿、庭院、供桌……图上所绘，竟像是一座藏在地下的宫殿。','choice']
  ],
  rebukeRole:'官差',
  accept:'愿效犬马之劳', refuse:'拒绝', rebuke:'这可不是来同你商量的。',
  defeat:'圣命难违', retry:'重生',
  note:'蜀僖王病逝、遣医与治丧见《大明蜀僖王圹志》。匠人受命一节为剧情演绎。'
};
