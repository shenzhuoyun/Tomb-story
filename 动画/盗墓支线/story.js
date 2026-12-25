// 所有时间以毫秒计。图片、音效和链接相对于本支线页面。
window.OLD = {
  title:'陵寝旧事', note:'有艺术改编成分', time:'陵寝落成多年后 · 夜半',
  labels:{skip:'跳过  》', replay:'重看', music:['开启声音','关闭声音'],view:'查看实景',map:'前往地图',hint:'点按照片里的两处光圈，辨认洞口。'},
  assets:{home:'visitor.webp', hills:'mound.webp', hall:'vault.webp',steps:'../../2 僖王陵/音效/脚步声.mp3',knock:null,music:OPENING.assets.music.replace('音效/','../../0 开篇介绍/音效/')},
  routes:{tour:'../../2 僖王陵/explore.html',map:'../../1 地图页/map.html'},
  timing:{intro:4100,char:55,ending:2800,fade:900},
  lines:[['来客','听说蜀王的陵寝，当年是你参与修建的？'],['我','何事？'],['来客','王爷已入土多年。那些金银珍宝，难道真要永远留在地下？'],['来客','事成之后，自然少不了你的那一份。']],
  paths:[
    {choice:'说干就干',ending:'有去无回',shots:[
      ['hills',3200,'那夜，我又回到了陵前。'],
      ['hall',4300,'从盗洞下来时，他说在上头等我。'],
      ['dark',3900,'我叫了他一声。','头顶那点光，忽然没了。']]},
    {choice:'想死别拉我',ending:'全身而退',shots:[
      ['shut',3300,'他没再劝。脚步声渐渐远了。'],
      ['hills',4400,'那一夜，山里还有谁去过？']]}
  ],
  year:'1978 年 · 成都', headline:'券顶上的两个洞',
  discovery:'扩建学校时，工人意外凿穿了地宫券顶。沉寂数百年的蜀僖王陵，重见天日。而巧的是，右边不远处便存在着一个被石头堵住的早期盗洞。',
  remains:'据报道，地宫内发现了两具男性遗骸。一具被认为属于蜀僖王，另一具身份未明。',
  question:'那个人是谁？他为什么留在了这里？',
  disclaimer:'本支线依据蜀僖王陵的考古发现与相关推测进行艺术演绎。盗墓者的身份、具体经历及死亡原因尚无确切定论。',
  spots:[['左侧方洞',31,38,'1978 年学校施工时意外凿穿，后来修补。'],['早期盗洞',50,42,'右侧不规则的洞口被石块堵住。它早于左侧的施工洞。']],
  documents:[
    {name:'券顶实景',image:'盗洞图.jpg',source:'https://www.thepaper.cn/newsDetail_forward_33337544?commTag=true#1'},
    {name:'报道摘图',image:'盗墓故事猜测.png',caption:'图中文字提到的工匠参与、同伙背叛，均属推测。'},
    {name:'简报图版',image:'简报图版.jpg',caption:'翁善良《成都明代蜀僖王陵发掘简报》所刊地宫图像。'}
  ],
  sources:[['发现经过 · 刘祝平访谈','https://sc.people.com.cn/n2/2021/0302/c345167-34599808.html'],['两具遗骸 · 覃觉民文章','https://www.thepaper.cn/newsDetail_forward_31379700']],
  // 填入 {name,image,caption} 后自动展示。
  extra:{remains:null,excavation:null,interview:null,bowl:null}
};
