// The game's words in Chinese (simplified): what i18n.js says them as. Looked for whole, as each is written in the
// English; names that are nobody's but the game's or a person's are left as they are (Grimoire Showdown, pmar, the
// addresses). `tools/texts.mjs` goes through the game with Chinese chosen and lists what is still in English.
export const WORDS = {
  // ---- the way in ----
  'spells, a rival, and five bosses': '法术、对手与五位首领',
  'Fight a boss': '挑战首领', 'five of them': '共五位',
  'Rival': '对手', 'a sorcerer with your spells': '与你使用同样法术的术师',
  'Sandbox': '沙盒', 'a target dummy and every spell': '一个木桩，以及全部法术',
  'Settings': '设置', 'Credits': '制作人员', 'Follow the development': '关注开发动态', 'Buy me a coffee': '请我喝杯咖啡',
  'Back': '返回', 'Choose a boss': '选择首领', 'Choose a map': '选择地图',
  'Mahoraga': '魔虚罗', 'he adapts to every attack he survives': '每挨过一种攻击，他便适应一种', 'beaten': '已击败', 'he fights at your side': '他与你并肩作战',
  'Sister Lize': '莉泽修女', 'the Ember Veil': '余烬之纱',
  'Gilgamesh': '吉尔伽美什', 'the golden king': '黄金之王',
  'Brother Ansel': '安塞尔修士', 'the Penitent': '悔罪者',
  'Carmilla': '卡蜜拉', 'of the Crimson Court': '绯红宫廷之主',
  'The meadow': '草原', 'where it began': '一切开始的地方',
  'The Vale': '河谷', 'two kilometres of country': '两公里的原野',
  'Shibuya by night': '夜之涩谷', 'a city to break': '一座任你破坏的城市',
  'Waking the meadow': '正在唤醒草原', 'Waking the Vale': '正在唤醒河谷', 'Waking Shibuya': '正在唤醒涩谷',
  'Sound': '音效', 'Music': '音乐', 'View': '视角', 'Quality': '画质', 'on': '开', 'off': '关',
  'from behind him': '第三人称（身后）', 'through his eyes': '第一人称',
  'Invert mouse (third person)': '反转鼠标（第三人称）', 'Invert mouse (first person)': '反转鼠标（第一人称）',
  'up / down': '上下', 'left / right': '左右', 'both': '全部',
  'auto': '自动', 'low': '低', 'medium': '中', 'high': '高',
  'Controls and more settings are in the pause menu, in game: P or Esc': '操作说明和更多设置在游戏内的暂停菜单里：按 P 或 Esc',
  'Arrows move': '方向键移动', 'Enter chooses': '回车确认', 'Esc goes back': 'Esc 返回',
  'Could not start: reload the page': '无法启动：请刷新页面',
  'Click to play': '点击开始游戏', 'Click to begin': '点击开始', 'Click to carry on': '点击继续', 'Tap to begin': '轻触开始', 'Tap to carry on': '轻触继续', 'Volume': '总音量', 'Sound effects': '音效', 'Touch a spell to cast it. Keep your thumb on it to hold the spell.': '轻触法术即可施放。按住不放即可持续施法。', 'The book shows your next three spells. Hold it to open the spell book and change them.': '书本按钮会显示接下来的三个法术。长按可打开法术书更换法术。', 'To fly, keep your thumb on the jump button.': '按住跳跃按钮即可飞行。', 'Push the stick past its edge to sprint.': '把摇杆推过边缘即可奔跑。', 'Drag anywhere on the right to look around. The target button locks your view on an enemy.': '在屏幕右侧任意处拖动即可转动视角。准星按钮可把视角锁定在敌人身上。', 'The button with a 2 is the second cast of the spell in your hand.': '带“2”的按钮是当前法术的第二种施放方式。', 'Domain Expansion: touch it, then choose which domain opens.': '领域展开：轻触它，然后选择要展开的领域。', 'Touch a spell to take it': '轻触法术即可取用', 'Touch a key on the wheel, or touch away to leave it': '轻触轮盘上的按键，或轻触别处取消', 'Turn your phone sideways': '请把手机横过来', 'Click, or press any button, to begin': '点击或按任意键开始',
  // (who made what)
  'is made by pmar. It grew out of Small Magic, which is made by blendi, with Patch: the meadow, the staff and the first spells come from it.': '由 pmar 制作。它脱胎于 blendi 用 Patch 制作的 Small Magic：草原、法杖和最初的法术都来自那里。',
  'Mahoraga is built on a first version made by Oddava (@oddava on X).': '魔虚罗以 Oddava（X：@oddava）制作的最初版本为基础。',
  'Music: "Achaidh Cheide", "Enchanted Valley" and "Evening Fall (Harp)" by Kevin MacLeod (incompetech.com), licensed Creative Commons: By Attribution 4.0, creativecommons.org/licenses/by/4.0': '音乐：Kevin MacLeod（incompetech.com）的《Achaidh Cheide》《Enchanted Valley》《Evening Fall (Harp)》，采用知识共享署名 4.0 许可，creativecommons.org/licenses/by/4.0',
  'The meadow, the staff, the spells and their circles are made in code. The medallions and the frame of a life are painted with image models.': '草原、法杖、法术及其法阵均由代码生成。徽章和生命条的边框由图像模型绘制。',
  'The wizard and his moves are from Mixamo. The recordings are from the Sonniss GDC Game Audio Bundles.': '巫师及其动作来自 Mixamo。录音来自 Sonniss GDC 游戏音频合集。',
  'Built on three.js, and on three-avbd by Steven Bobyn for what breaks.': '基于 three.js 构建；破坏效果使用 Steven Bobyn 的 three-avbd。',
  'Grimoire Showdown is free. I make it alone: countless hours and a lot of effort go into every boss, spell and map. If you enjoy it, a coffee helps me keep going.': 'Grimoire Showdown 完全免费。我独自一人制作：每一位首领、每一个法术、每一张地图都花了无数个小时和大量心血。如果你喜欢它，一杯咖啡能帮我继续做下去。',
  'Copy the link': '复制链接', 'Link copied': '链接已复制',
  'New bosses, spells and maps are shown here first.': '新的首领、法术和地图会最先在这里公布。',
  'Copy the Instagram link': '复制 Instagram 链接', 'Copy the X link': '复制 X 链接', 'Instagram link copied': 'Instagram 链接已复制', 'X link copied': 'X 链接已复制',

  // ---- loading ----
  'Growing the trees': '正在栽种树木', 'Laying in the hills': '正在铺设山丘', 'Letting the light in': '正在引入光线', 'Painting the sky': '正在描绘天空',
  'Raising the walls': '正在筑起墙垣', 'Rolling out the grass': '正在铺开草地', 'Setting the stones': '正在安放石块', 'Taking up the staff': '正在拿起法杖',
  'No buildings here: this browser has no WebGPU': '此处没有建筑：当前浏览器不支持 WebGPU',
  'Turn on hardware acceleration in your browser': '请在浏览器中开启硬件加速',
  'King of Uruk': '乌鲁克之王', 'The Penitent': '悔罪者', 'Ansel': '安塞尔', 'Lize': '莉泽', 'The Countess': '女伯爵', 'The Crimson Court': '绯红宫廷',

  // ---- the game's menu ----
  'Paused': '已暂停', 'Resume': '继续', 'Controls': '操作说明', 'Leave to the title': '返回标题界面', 'Back to the title': '返回标题界面',
  'Controller shown as': '手柄按键显示为', 'by the controller': '跟随手柄', 'Performance display': '性能显示', 'on (F3)': '开（F3）', 'off (F3)': '关（F3）',
  'Menu sounds': '菜单音效', 'Piece': '曲目', 'Rules': '规则', 'Play a friend': '与好友对战', 'Practise': '练习', 'Practise while you wait': '等待时先练习',
  'Quick match': '快速匹配', 'Stay here': '留在这里', 'The fight is over': '战斗结束', 'Looking about': '环顾四周', 'Looking for a rival': '正在寻找对手',
  'Send your friend the link': '把链接发给好友', 'change in Settings': '可在设置中更改', 'Reset': '重置', 'Spellbook': '法术书',
  // (the controls)
  'Move': '移动', 'Look': '视角', 'Aim': '瞄准', 'Sprint': '奔跑', 'Jump': '跳跃', 'Pause': '暂停', 'Ward': '屏障', 'Lightning': '闪电', 'Wall of stone': '石墙',
  'Jump, and again in the air': '跳跃，空中可再跳一次', 'Fire, larger the longer': '火焰，按得越久越大',
  'Dash; upward with Space': '冲刺；配合空格可向上', 'Dash; upward with Space. Held on, sprint': '冲刺；配合空格可向上。按住不放则奔跑',
  'Cast; hold for more': '施法；按住可蓄力', 'Change spell': '切换法术', 'Change the view': '切换视角', 'Reset the meadow': '重置草原', 'Sound on or off': '开关声音',
  'Hide the line of controls': '隐藏操作提示栏', 'Left button': '鼠标左键', 'Right button': '鼠标右键', 'Space': '空格', 'P or Esc': 'P 或 Esc',
  'Left button, tapped': '轻点鼠标左键', 'Left button, held': '按住鼠标左键', 'Q or the wheel': 'Q 或滚轮', 'E, held': '按住 E',
  '1 to 9, or the wheel': '1 至 9，或滚轮', '9: click, then drag': '9：点击后拖动', '9, right button': '9，鼠标右键', '5, right button': '5，鼠标右键',
  '0, once Mahoraga is beaten': '0（击败魔虚罗之后）', '2: hold, and draw': '2：按住并描绘', '5: hold, and draw': '5：按住并描绘', '4 held, then 9': '按住 4，再按 9',
  'The book of spells: click a spell to take it; one with no key asks which key': '法术书：点击法术即可取用；尚未绑定按键的法术会询问用哪个键',
  'Cleave: time stops; draw the line, let go to cut': '捌：时间停止；画出一线，松开即斩',
  'Cleave: a lattice of cuts, thrown': '捌：掷出一张斩击之网', 'Cleave: never mind': '捌：取消',
  'Mahoraga: hold, and he comes to your side': '魔虚罗：按住，他便来到你身边',
  'Defensive Magic: hexagons of light where you draw; let go to set them': '防御魔法：在描绘之处生成光之六边形；松开即固定',
  'Zoltraak: circles where you draw; let go, they fire at what you looked at': '佐尔特拉克：在描绘之处生成法阵；松开后，它们射向你注视的目标',
  'The great Zoltraak: one beam through everything': '大佐尔特拉克：一道贯穿万物的光束',
  'Domain Expansion: the Shrine, where everything is cut': '领域展开：御厨子，其中的一切都被斩切',
  'The rival mage: send away, or call back': '对手术师：遣走，或召回',
  'The Colossus: hold, then let go': '巨像：按住，然后松开', 'The Colossus: a giant strikes where the circle is': '巨像：巨人击向法阵所在之处',
  // (the line of controls on the view)
  'WASD move': 'WASD 移动', 'Shift dashes, hold to sprint': 'Shift 冲刺，按住奔跑', 'Space jump': '空格跳跃', 'Left button casts, hold for more': '左键施法，按住蓄力',
  'Middle button holds the eye on a foe': '中键锁定敌人', 'M: sound on or off': 'M：开关声音', 'H: the controls': 'H：操作说明',
  '1 to 9 or the wheel changes spell': '1 至 9 或滚轮切换法术', 'V changes the view': 'V 切换视角', 'P pauses': 'P 暂停', 'H hides this': 'H 隐藏此栏',
  'Drag to cut': '拖动以斩切',

  // ---- lives, and what is said of a fight ----
  'You': '你', 'The Rival': '对手', 'The rival': '对手', 'Dummy': '木桩', 'The Dummy': '木桩', 'Defeated': '落败',
  'last hit': '上次伤害', '· total': '· 总计', 'DPS (4 s)': '每秒伤害（4 秒）',
  'at your side': '与你并肩', 'the ritual': '调伏仪式',
  'Divine General Subjugated': '神将已调伏', 'Mahoraga comes at your side now': '从此魔虚罗将与你并肩作战', 'press 0 and hold to call him': '按 0 并按住即可召唤他',
  'Mahoraga is yours: press 0 and hold to call him': '魔虚罗已归你所有：按 0 并按住即可召唤他', 'Mahoraga is yours: he is on one of your keys': '魔虚罗已归你所有：他就在你的某个按键上',
  'Gilgamesh Defeated': '吉尔伽美什已被击败', 'his treasury is shut': '他的宝库已然关闭',
  'Sister Lize Defeated': '莉泽修女已被击败', 'her vigil is ended': '她的守夜已经结束',
  'The Penitent Absolved': '悔罪者已获赦免', 'the briar is still': '荆棘归于沉寂',
  'The Court Adjourned': '宫廷休会', 'the countess sleeps': '女伯爵已安眠',
  'Carmilla · The Countess': '卡蜜拉 · 女伯爵', 'Carmilla · The Crimson Court': '卡蜜拉 · 绯红宫廷',
  'Eight-Handled Sword Divergent Sila Divine General Mahoraga': '八握剑异戒神将魔虚罗',
  // (the words said as each is called)
  'With this treasure, I summon…': '以此宝物，我召唤……', 'Eight-Handled Sword': '八握剑', 'Divergent Sila Divine General': '异戒神将',
  'A sister keeps her vigil…': '一位修女守着长夜……', '…in ash, by one small flame.': '……在灰烬里，伴着一簇小小的火苗。', 'Kindle.': '燃起吧。',
  'Every treasure under heaven…': '普天之下的一切珍宝……', '…has one keeper.': '……只有一位主人。', 'Kneel.': '跪下。',
  'I kept the fast forty years…': '我守斋四十年……', '…and it grew in me.': '……它却在我体内生长。', 'Forgive me.': '宽恕我。', 'Hortus conclusus.': '此乃紧闭之园。',
  'The court is in session…': '宫廷开席……', '…and its lady is thirsty.': '……而它的女主人渴了。', 'Kneel.': '跪下。', 'Shall we dance?': '共舞一曲？',
  // (Mahoraga's spell, once he is theirs)
  'Hold through the four lines to call him': '按住直到念完四句咒文，将他召来',
  'Hold: the ritual, and yours will fight it': '按住：调伏仪式，你的魔虚罗将迎战', 'right button: yours': '右键：你的魔虚罗',
  'Hold: the ritual, untamed': '按住：调伏仪式（未调伏）', 'right button: at your side': '右键：与你并肩',
  'Click: he strikes where you aim': '点击：他攻击你瞄准之处', 'hold: he goes': '按住：他离去', 'right button: the ritual': '右键：调伏仪式',
  'Hold: he comes to your side': '按住：他来到你身边', 'right button: the ritual, untamed': '右键：调伏仪式（未调伏）',
  // (Sky Manipulation)
  'Turn away to pull it tight': '转开视线将它拉紧', 'release to throw': '松开即掷出', 'what flies near you is caught': '飞近你的东西会被接住',
  'Release to strike': '松开即击出', 'Hold: grab the sky': '按住：抓住天空', 'Right button: Thin Ice Breaker': '右键：薄冰碎',
  'gathering': '蓄力中', 'about to break': '即将破碎', 'release to throw it back': '松开即掷回', 'turn away to pull': '转开视线来拉扯',
  // (the Domain)
  'Malevolent Shrine': '伏魔御厨子', 'Malevolent Shrine (first)': '伏魔御厨子（初式）', 'Malevolent Shrine (open)': '伏魔御厨子（无壁）', 'Domain': '领域', 'Domaine': '领域',
  // (the stand, and the melee)
  'Stand: Ora Rush (right button, held)': '替身：连打（按住右键）', 'Stand: Punch (right button)': '替身：出拳（右键）', 'Stand: Stop Time (left button)': '替身：时间停止（左键）',
  'Black Flash': '黑闪', 'Chain': '连击', 'Divergent Fist': '径庭拳', 'Manji Kick': '卍踢', 'Stinger': '突刺',
  // (the training board)
  'Training': '训练', 'Still': '静止', 'Moves': '移动', 'Fights': '战斗', 'Attack, again and again': '反复使用的攻击', 'Every': '每隔', 's': '秒', 'None': '无',
  'T: show or hide this': 'T：显示或隐藏此面板', 'click outside to play': '点击面板之外继续游戏',
  'Great Zoltraak': '大佐尔特拉克', 'Flying slash (Cleave)': '飞斩（捌）', 'Hollow Purple (Gojo)': '虚式「茈」', 'Red shot': '赫之光弹', 'Staff (melee)': '法杖（近战）',
  'Purple': '茈', 'ice': '冰', 'skycatch': '天空操术：接住', 'skythrow': '天空操术：掷回',

  // ---- the spells: their names ----
  'Earth': '大地', 'Blue': '苍', 'Sky Manipulation': '天空操术', 'Defensive Magic': '防御魔法', 'Zoltraak': '佐尔特拉克', 'Hollow Purple': '虚式「茈」', 'Red': '赫',
  'Domain Expansion': '领域展开', 'Cleave': '捌', 'Time': '时间', 'Fire': '火焰', 'Frost': '冰霜', 'Wind': '疾风', 'Growth': '生长', 'Explosion': '爆裂',
  'Singularity': '奇点', 'Tornado': '龙卷', 'Zenith': '天顶', 'Doom': '末日', 'Colossus': '巨像',
  // ---- what Mahoraga learns ----
  'Annihilation': '湮灭', 'Ash Hands': '灰烬之手', 'Black Cuts': '黑斩', 'Blast': '爆炸', 'Blows': '殴打', 'Chains': '锁链', 'Cloth of the Sky': '天空之布', 'Compline': '夜祷',
  'Embers': '余烬', 'Flying Cuts': '飞斩', 'Gravity': '重力', 'Sky': '天空', 'Stopped time': '停止的时间', 'The Bident': '双叉戟', 'The Blood': '鲜血', 'The Briar': '荆棘', 'The Masquerade': '假面舞会', 'The Cleave': '捌',
  'The Parting': '天地开辟', 'The Shrine': '御厨子', 'The Sickle': '镰剑', 'The Stand': '替身', 'The Thicket': '荆丛', 'The Treasury': '宝库', 'Vespers': '晚祷',

  // ---- the spells: what each is ----
  'A bolt that bursts where it lands, and sets light to what will burn.': '一枚落地即炸的火弹，能点燃一切可燃之物。',
  'A gust that lays the grass flat, strips the leaves, and drives fire on.': '一阵压平青草、卷走树叶、助长火势的狂风。',
  'Cold that whitens the grass, puts out fire, and freezes water hard enough to walk on.': '让青草结霜、扑灭火焰的寒气，还能把水冻得足以行走。',
  'What was burnt or frozen comes back, and more: long grass, and flowers where there were none.': '被烧毁或冻结的一切重新生长，而且更盛：长长的草，以及原本没有的花。',
  'Circles gather in the sky over a place, and then nothing is left standing there.': '法阵在某处上空聚集，随后那里再无一物矗立。',
  'A black hole, held open over a place. It takes in whatever is near, and throws it all out as it shuts.': '在某处上方撑开的黑洞。它吞入附近的一切，闭合时又全部抛出。',
  'A whirlwind called down over a place, and led about by where the staff points.': '召到某处的龙卷风，随法杖所指而移动。',
  'A sun made over the staff. It carries you up into the sky under it, and is thrown at where you look.': '在法杖上方造出的一轮太阳。它带着你升入空中，再被掷向你注视之处。',
  'A red hole opens in the sky over the place you look at. While you hold it, it pulls up everything under it: buildings, and whoever you are fighting. Let go, and it shuts and throws it all back down.': '你注视之处的上空裂开一个红色的洞。按住期间，它把下方的一切吸上去：建筑，还有你的对手。松开后它闭合，并把一切砸回地面。',
  'Rings of runes written on the ground wherever you look. Let go, and a pillar of rock rises out of each and goes after your foe; the pillars stand until something breaks them.': '在你注视的地面写下符文之环。松开后，每个环中升起一根岩柱，追击你的敌人；岩柱会一直矗立，直到被打碎。',
  'A dark bead opens where you aim, and the meadow goes up to it in slabs, stones and trees, crushed into a ball. Let go, and it falls.': '你瞄准之处张开一颗暗珠，草原的地块、石头和树木被吸上去，压成一个球。松开，它便落下。',
  'The space where you look is grabbed and drawn out as you turn. Let go and it snaps back; drawn too far, it breaks like glass.': '抓住你注视的那片空间，随你转身而被拉长。松开它便弹回；拉得太远，它会像玻璃一样碎裂。',
  'A ward of hexagons of light stands before you at once and turns as you look. It stops whatever comes through it, a blow, a cut, fire, a hand reaching for you: all but the greatest things, which break it. Let go and it stands where it was a moment.': '一面由光之六边形组成的屏障瞬间立在你面前，并随你的视线转动。它挡下穿过的一切：打击、斩击、火焰、伸向你的手——除了最强大的东西，那会击碎它。松开后，它在原处再停留片刻。',
  'The world all but stops and you write small circles in the air. Let go, and each looses a beam at what you were looking at, one after another.': '世界几乎静止，你在空中写下小小的法阵。松开后，每个法阵依次向你注视的目标射出一道光束。',
  'A cone of force that throws everything before you off its feet. Red meeting Blue makes a Hollow Purple.': '一道把你面前的一切掀翻的锥形冲击。赫与苍相遇，便成虚式「茈」。',
  'Draw and Spurn, blue and red, brought together and made one, and thrown: whatever it passes through is simply gone, leaving a clean round trench.': '吸引与排斥，苍与赫，合而为一并掷出：它穿过的一切都凭空消失，只留下一道光滑的圆形沟壑。',
  'A domain rises about you: the Shrine, where everything inside is cut over and over. Its third kind has no walls and covers the whole map.': '领域在你周围升起：御厨子，其中的一切被反复斩切。第三种没有墙壁，覆盖整张地图。',
  'A line drawn across the view. Everything it crosses comes apart along it, the hill too, and Mahoraga with it, for a while.': '在视野中画出一条线。它穿过的一切都沿线分开，山丘也一样，魔虚罗也一样——暂时如此。',
  'Everything stops where it is, and you walk on. Wound back, what was broken mends. While it is in hand your stand is at your back.': '一切停在原地，而你继续前行。倒转时间，破碎的东西会复原。手持此法术时，你的替身就在你身后。',
  'The Ten Shadows: the Divine General Mahoraga. He hunts you, and learns from each attack he survives; the wheel over his head turns, and he grows. Cut him with the Cleave and he puts himself back together.': '十种影法术：神将魔虚罗。他追猎你，并从每一次挨过的攻击中学习；头顶的法轮转动，他便成长。用「捌」把他斩开，他会自己拼回去。',
  'Sister Lize, the Ember Veil. A sister walks out of the ash, hooded, her hands joined; she closes them on a small flame and takes fire, hem and hair. She glides, and is never where she was: she goes to ash and is behind you, or about you, a cleave of fire cut at you from each place. Where her flames fall the ground burns. Bring her down a way and her Vigil of Cinders closes over the meadow.': '莉泽修女，余烬之纱。一位修女从灰烬中走出，戴着兜帽，双手合十；她拢住一簇小小的火苗，随即衣摆与发梢一同燃起。她滑行而过，从不停留在原处：化作灰烬，出现在你身后或四周，每到一处便向你斩出一道火焰。她的火焰落下之处，大地燃烧。把她的生命削去一截，她的「余烬守夜」便会笼罩整片草原。',
  'Gilgamesh, king of Uruk, the golden king, keeper of every treasure under heaven. He stands with his arms folded and his treasury is thrown at you out of seals, without a pause: behind him, over you, round you, under you. His chains hold you where you stand; his hand throws you through a seal into what he has made ready. He has eight arms, and shows them a pair at a time as he is hurt: bow and sickle-sword, spear and shield, tablet and mace; each pair makes him faster. Twice he raises Uruk about you, and none leave it; and at the last he parts heaven from earth along a lane of light.': '吉尔伽美什，乌鲁克之王，黄金之王，普天之下一切珍宝的主人。他抱臂而立，宝库中的兵器从法印里不停地向你射来：从他身后、你的头顶、四周、脚下。他的锁链把你锁在原地；他的手把你掷过法印，送进他早已备好的陷阱。他有八条手臂，每受一次重创便亮出一对：弓与镰剑，矛与盾，泥板与钉锤；每多一对，他就更快。他会两次在你周围升起乌鲁克城，无人能离开；最后，他沿着一道光之甬道分开天与地。',
  'Brother Ansel, the Penitent, of Sister Lize\'s house: he kept its fast forty years, and what he would not feed grew in him. He walks with his hands joined and the briar out of his back fights for him: a cane thrown like a whip, three from three sides, one up out of the ground under you, two round him low. A cane that takes hold of you draws you in, and he feeds, and is mended. Once he kneels, and the ground about you comes up in rings. Brought to half he stops asking to be forgiven, and nothing more comes out of the ground: ten canes, four of them legs that carry him and hang him in the air; his thorned hand; three canes bound into a club that throws you a long way; a cane that takes you from far off and whirls you, or draws you up to be struck from place to place in the air. Twice he binds six into one great club and holds it over him.': '安塞尔修士，悔罪者，与莉泽修女同出一院：他守斋四十年，而他不肯喂养的东西在他体内生长。他双手合十而行，背上长出的荆棘替他战斗：一根荆条像鞭子般甩出，三根从三面袭来，一根从你脚下破土，两根贴地环绕他。缠住你的荆条会把你拖过去，他便进食、疗伤。他会跪下一次，你周围的地面随之成环隆起。生命降到一半时，他不再祈求宽恕，地下也不再冒出什么：十根荆条，其中四根是把他托起、悬在空中的腿；他长满尖刺的手；三根荆条捆成一根把你打飞老远的棍棒；一根荆条从远处卷住你，把你抡起，或者吊到空中四处击打。他会两次把六根荆条捆成一根巨棒，高举过头。',

  // ---- the book ----
  'Spells': '法术', 'Click: take it': '点击：取用', 'Right-click: choose its key': '右键：选择按键', 'Tab: close': 'Tab：关闭',
  'Click a key on the wheel, or press it': '点击轮盘上的按键，或直接按下它', 'click away to leave it': '点击别处则保持原样', 'which key?': '用哪个键？',
  'tied to ribbon': '系在丝带', 'none.': '没有。', 'the cat ate one.': '猫吃掉了一个。', '(not drawn yet. ask me later.)': '（还没画。以后再问我。）',
  'Watch the wheel. Change your attack when it turns.': '盯住法轮。它一转，就换一种攻击。',
  'Watch where the seals point. Never stand still. Jump his ring.': '看清法印指向哪里。绝不要站着不动。跳过他的光环。',
  'Do not let it take hold of you. Strike him while he has you. Never stand before the club.': '别让它缠住你。被他抓住时就狠狠打他。绝不要站在棍棒前面。',
  'Her blood glows before it strikes: keep moving. Among the dancers, the one with red eyes is her. Strike her when she bows, or when she lands. Nothing hurts her inside her sphere of blood.': '她的血在出击前会发亮：不要停下脚步。舞者之中，红眼的那个就是她。趁她行礼或落地时出手。她在血球之中时，什么都伤不到她。',
  'Carmilla of the Crimson Court, a countess of the old blood. She does not hurry. Claws like a waltz, a lunge with a blade of blood, needles thrown one after another, spears raining from above; hit her hard and she turns to mist and stands somewhere else. Her domain is the Masquerade: a closed ballroom under a red moon, and a court of masked dancers she hides among. Find her and strike her to break it. At half life the Crimson Court begins and lasts until she falls: night, a ballroom floor of dark wood, dancers everywhere and her court watching from the seats. She hides among the dancers and strikes out of them, or flies up on bat wings with a chalice whose blood fights for her: lashes, spears, then a sphere of blood that sends streams homing after you. If her waltz touches you, she takes you as her partner.': '绯红宫廷的卡蜜拉，古老血族的女伯爵。她从不着急。利爪如华尔兹，以血刃突刺，血针一根接一根掷出，血矛从天而降；重创她，她便化作雾气，出现在别处。她的领域是假面舞会：红月之下一座封闭的舞厅，她就藏身在满场戴面具的舞者之中。找出她并击中她，领域便会破碎。生命减半时，绯红宫廷开启，直到她倒下才结束：夜色降临，深色木地板的舞池，处处是舞者，她的宫廷在看台上观战。她藏在舞者之中，从人群里杀出；或展开蝙蝠之翼升空，手持圣杯，杯中之血为她而战：抽击、血矛，然后是一颗血球，放出追踪你的血流。若她的华尔兹碰到你，她便把你当作舞伴。',
  'Hold through the words to call her': '按住直到念完咒文，将她召来',
  'Watch the ground under you. When it glows, move.': '留意脚下的地面。它一发光，就走开。',
  // (what the wizard wrote in its margins)
  'Hot Ball': '热球', 'no.': '不行。', 'Fwoosh': '呼啦', 'NO.': '绝对不行。', 'NOT at the hedge!!': '不许对着树篱！！', '(there is no hedge now.)': '（现在没有树篱了。）',
  'was my good quill.': '这曾是我最好的羽毛笔。', 'it sets light to what will burn. everything will burn.': '它点燃一切可燃之物。而一切都可燃。', 'hats lost:': '丢掉的帽子：',
  'warm. keep it away from the book.': '暖和。别让它靠近这本书。', 'note to self: buy a bucket. (see Singularity.)': '备忘：买个水桶。（见「奇点」。）', 'then stamp on it.': '然后踩灭它。', 'boils tea. eventually.': '能烧茶。迟早能。',
  'Brr': '嘶', 'Cold Pour': '冷浇', 'NOT on the stairs!!': '不许在楼梯上用！！', '(twice.)': '（两次。）', 'he was in the pond. he did not mind.': '他当时在池塘里。他不介意。',
  'the duck was fine. the duck is ALWAYS fine.': '鸭子没事。鸭子永远没事。', 'falls on the ice:': '在冰上摔倒：', 'puts out Fire. ask me how I know.': '能灭掉「火焰」。别问我怎么知道的。',
  'do not lick the staff. do not ask.': '别舔法杖。别问。', 'then walk slowly.': '然后慢慢走。', 'the cat slid.': '猫滑出去了。',
  'Big Puff': '大喘气', 'Huff': '呼', 'NOT on washing day!!': '晾衣服那天不许用！！', '(the robes are in the next valley.)': '（袍子在隔壁山谷了。）', 'hen. airborne.': '母鸡。升空了。',
  'it drives fire on. do NOT help Fire.': '它助长火势。千万别帮「火焰」的忙。', 'smells of somewhere else.': '有股别处的味道。', 'note to self: nail the hat on.': '备忘：把帽子钉在头上。', 'then hold your hat.': '然后按住帽子。', 'me, after my hat.': '我，在追我的帽子。',
  'Sorry': '对不起', 'too honest.': '太老实了。', 'Undo': '撤销', 'NOT in the house!!': '不许在屋里用！！', '(the kitchen is a meadow now.)': '（厨房现在是一片草地了。）', 'was a seed at breakfast.': '早饭时它还是颗种子。',
  'it brings back what was burnt. that is why I have it.': '它让烧掉的东西长回来。所以我才留着它。', 'things put right:': '修好的东西：', 'the flowers hum. a different tune.': '花在哼歌。调子不一样。',
  'the snail approves. the snail approves of nothing else.': '蜗牛表示赞许。蜗牛对别的一概不赞许。', 'then say sorry.': '然后说声对不起。', 'he lives here now.': '他现在住这儿了。', 'Gerald.': '杰拉德。',
  'Boom': '轰', 'too small a word.': '这个词太小了。', 'The Loud One': '很吵的那个', 'COUNT TO THREE. THEN RUN.': '数到三。然后跑。', '(I counted to two.)': '（我数到了二。）', 'hen. deaf now.': '母鸡。现在聋了。',
  'the keep was there on Tuesday.': '星期二那座塔楼还在。', 'eyebrows left:': '剩下的眉毛：', 'the circles are the pretty part.': '法阵是好看的部分。',
  'let go sooner and it comes to nothing. so do NOT sneeze.': '提前松开就前功尽弃。所以千万别打喷嚏。', 'then run. further.': '然后跑。再远点。', 'me. further.': '我。在更远的地方。',
  'The Nothing': '虚无', 'Hungry Dot': '饿点', 'DO NOT LOOK IN.': '不要往里看。', '(it looks back.)': '（它会看回来。）', 'the bucket.': '水桶。',
  'it took the well. and the bucket. and Tuesday.': '它吞了井。还有水桶。还有星期二。', 'taken so far:': '目前被吞掉的：', 'it is not hungry. it is just rude.': '它不是饿。它只是没礼貌。',
  'let go BEFORE it is full. I do not know what full is.': '要在它吃饱之前松开。我不知道它怎样才算饱。', 'then count the hens.': '然后数数母鸡。', 'the snail saw everything.': '蜗牛全都看见了。',
  'Big Wind': '大风', 'The Twirler': '转转', 'NOT near the cottage!!': '不许在小屋附近用！！', '(there is no cottage now.)': '（现在没有小屋了。）', 'hen. cross.': '母鸡。生气了。',
  'it follows the staff. do NOT scratch your nose.': '它跟着法杖走。千万别挠鼻子。', 'hens aloft:': '飞上天的母鸡：', 'it hums at night.': '它夜里会嗡嗡响。',
  'note to self: tie down the shed. and the cat.': '备忘：把棚子拴牢。还有猫。', 'then run.': '然后跑。', 'me, leaving.': '我，正在离开。', 'the cat walked in it.': '猫从上面走过。',
  'my favourite': '我的最爱', 'Wait': '等等', 'Again': '再来', 'again.': '又来。', 'stop it.': '别闹了。', 'WIND IT BACK. SAY NOTHING.': '倒回去。什么也别说。',
  '(nobody saw. nobody will.)': '（没人看见。以后也不会有。）', 'the hens remember.': '母鸡们记得。', 'everything stops. the tea stays hot. USE THIS.': '一切都停了。茶还是热的。好好利用这点。',
  'Tuesdays this week:': '这周的星期二：', 'I wrote this page tomorrow.': '这一页是我明天写的。', 'if you can read this I have not wound back far enough.': '如果你读得到这句，说明我倒得还不够远。',
  'then act natural.': '然后装作若无其事。', 'still warm.': '还热着。', 'Gerald. (again.)': '杰拉德。（又是他。）', 'again? again.': '又来？又来。',
  'The Line': '那条线', 'too modest.': '太谦虚了。', 'Snip': '咔嚓', 'MEASURE TWICE.': '量两次。', '(I measured once.)': '（我只量了一次。）', 'my quill. both of it.': '我的羽毛笔。两截都是。',
  'the hill came off whole. it is in the stream now.': '那座山丘整个掉下来了。现在在小溪里。', 'things in two:': '变成两半的东西：', 'the line is the quiet part.': '那条线是安静的部分。',
  'never draw it toward the bo': '绝不要朝着这本书画', 'then step back.': '然后退后。', 'the cat is fine. I checked. twice.': '猫没事。我检查过了。两次。',
  'Hollow One': '空的那个', 'too bleak.': '太凄凉了。', 'Both At Once': '两个一起', 'DO NOT POINT AT THE WELL.': '不要对着井。', '(there is no well. or ground under it.)': '（已经没有井了。井下面的地也没了。）',
  'gone. not even dust.': '没了。连灰都不剩。', 'Draw pulls in. Spurn pushes out. Together they erase.': '吸引往里拉。排斥往外推。合在一起就是抹除。', 'things unmade:': '被抹掉的东西：',
  'hold on and it remembers the words.': '一直按住，它就会想起那几句咒文。', 'note to self: never fire downhill toward the cottage.': '备忘：绝不要朝山下小屋的方向发射。',
  'then look at the trench.': '然后看看那道沟。', 'me, peering over the edge.': '我，正从边上往下瞧。', 'careful': '小心',
  'Everything Gone': '全没了', 'honest.': '很老实。', 'The Quiet One': '安静的那个', 'it is NOT quiet.': '它一点也不安静。', 'STAND INSIDE THE BARRIER!!': '站在结界里面！！',
  '(the barrier is the whole point.)': '（结界才是重点。）', 'hen. outside. somehow fine.': '母鸡。在外面。居然没事。', 'hold it longer and there is no meadow left.': '按得再久一点，草原就一点不剩了。',
  'meadows dusted:': '化成灰的草原：', 'the lines rise up from the earth first.': '那些线条先从地里升起来。', 'do NOT cast indoors. there is no indoors after.': '千万别在室内施放。放完就没有室内了。',
  'then press R.': '然后按 R。', 'was here.': '到此一游。', 'LOST: one bucket.': '寻物：水桶一个。', '(see Singularity)': '（见「奇点」）', 'NOT mine.': '不是我的。',
  '(he will not leave.)': '（他赖着不走。）', 'still on page one.': '还停在第一页。', '(give him time.)': '（给他点时间。）', 'tea. then magic.': '先喝茶。再施法。', '(never the other way.)': '（顺序绝不能反。）',
};

// ---- a faster graphics card left unused (cards.js): what to do about it, said with a full stop in the menu and without
// elsewhere; of the Patch app if the game is played in it, else of whichever it is played in ----
for (const [what, zhWhat, again, zhAgain] of [['the Patch app', ' Patch 应用', 'the Patch app', ' Patch 应用'], ['the app you play in (your browser, or the Patch app)', '你用来玩游戏的程序（浏览器或 Patch 应用）', 'your browser or the Patch app', '浏览器或 Patch 应用']]) {
  for (const [en, zh] of [
    [`In Windows, open Settings > System > Display > Graphics, add ${what}, set it to High performance, then restart it`, `在 Windows 中打开「设置 > 系统 > 屏幕 > 显示卡」，添加${zhWhat}，将其设为「高性能」，然后重启它`],
    [`In System Settings > Battery, turn off automatic graphics switching, then restart ${again}`, `在「系统设置 > 电池」中关闭「自动切换图形卡模式」，然后重启${zhAgain}`],
    [`Set ${what} to use the high-performance graphics card in your system settings, then restart it`, `请在系统设置中让${zhWhat}使用高性能显卡，然后重启它`],
  ]) { WORDS[en] = zh; WORDS[`${en}.`] = `${zh}。`; }
}
// (what else to try, where the first does not change the card: the browser's own switch keeps the name the browser shows)
for (const [en, zh] of [
  ['If the card does not change: in Chrome or Edge, open chrome://flags (edge://flags), turn on Force High Performance GPU, and restart the browser', '如果显卡没有切换：在 Chrome 或 Edge 中打开 chrome://flags（edge://flags），开启「Force High Performance GPU」，然后重启浏览器'],
  ['If the card does not change, set the Patch app to the fast card in the NVIDIA Control Panel or AMD Software as well', '如果显卡没有切换，还需在 NVIDIA 控制面板或 AMD Software 中把 Patch 应用设为使用高性能显卡'],
]) { WORDS[en] = zh; WORDS[`${en}.`] = `${zh}。`; }
// (the page that says what to do when the game is slow: about.js. What F3 writes stays in English, so it is quoted so)
Object.assign(WORDS, {
  'How to fix lag': '卡顿怎么办', 'Fix 1': '方法一', 'Fix 2': '方法二', 'Fix 3': '方法三',
  'If the game is slow, your browser is probably using the wrong graphics card. Try these three fixes, in order.': '如果游戏很卡，多半是浏览器用错了显卡。请按顺序试试这三个方法。',
  'Turn on hardware acceleration: in Chrome or Edge, open Settings > System and turn on "Use graphics acceleration when available". Then restart the browser.': '开启硬件加速：在 Chrome 或 Edge 中打开「设置 > 系统」，开启「使用图形加速功能（如果可用）」，然后重启浏览器。',
  'In Windows, open Settings > System > Display > Graphics, add your browser or the Patch app, set it to High performance, then restart it.': '在 Windows 中打开「设置 > 系统 > 屏幕 > 显示卡」，添加你的浏览器或 Patch 应用，将其设为「高性能」，然后重启它。',
  'Open chrome://flags (edge://flags on Edge), turn on "Force High Performance GPU", then relaunch the browser.': '打开 chrome://flags（Edge 则是 edge://flags），开启「Force High Performance GPU」，然后重启浏览器。',
  'To check, press F3 in game: "drawn by" should name your real graphics card, not one marked "(built-in)".': '想确认是否生效，在游戏中按 F3：“drawn by” 后面应该是你真正的显卡，而不是标着 “(built-in)” 的那块。',
});
WORDS['see Settings'] = '详见设置'; WORDS['Graphics card'] = '显卡'; WORDS['the slower one is in use'] = '正在使用较慢的那块'; WORDS['built-in'] = '集成显卡';

// ---- how each spell is cast: said whole (on the view), and a step at a time (in the book) ----
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** A spell's casting: its steps, [English, Chinese] each; `sep` what joins them in the English (';' or ','). */
function cast(sep, ...steps) {
  WORDS[cap(steps.map(([en]) => en).join(`${sep} `))] = steps.map(([, zh]) => zh).join(sep === ';' ? '；' : '，');
  for (const [en, zh] of steps) WORDS[`${cap(en)}.`] = `${zh}。`;
}
cast(',', ['hold for a ball of it', '按住凝成火球'], ['let go to throw', '松开掷出']);
cast(',', ['hold for a wider one', '按住让它更宽'], ['let go to throw', '松开掷出']);
cast(',', ['hold to pour it', '按住倾泻']);
cast(';', ['hold until it goes', '一直按住直到它发动'], ['let go sooner and it comes to nothing', '提前松开则前功尽弃']);
cast(',', ['hold it open', '按住让它张开'], ['let go to shut it', '松开让它闭合']);
cast(',', ['hold to keep it open', '按住让它保持张开'], ['let go to shut it', '松开让它闭合']);
cast(',', ['hold to lead it', '按住引导它'], ['let go to leave it', '松开任它留下']);
cast(';', ['hold, and it lifts you', '按住，它会把你托起'], ['look where it should go', '看向它该去的地方'], ['let go to throw it', '松开将它掷出']);
cast(',', ['hold and look about to write the rings', '按住并环顾四周写下符文之环'], ['let go to raise them', '松开升起岩柱']);
cast(';', ['hold to gather, let go to drop it', '按住聚集，松开让它落下'], ['the other button, held, draws a way for it to go', '按住另一键，可为它画出行进路线']);
cast(';', ['hold and turn to stretch it, let go to snap it back', '按住并转身将它拉长，松开让它弹回'], ['the other button: Thin Ice Breaker', '另一键：薄冰碎']);
cast(';', ['hold to keep the ward before you, let go to leave it standing', '按住让屏障保持在你面前，松开让它留在原地'], ['the other button raises a sphere about you', '另一键在你周围升起一个球形屏障']);
cast(';', ['hold and look to write the circles, let go to fire them', '按住并移动视线写下法阵，松开发射'], ['the other button: the great one', '另一键：大佐尔特拉克']);
cast(';', ['press to throw it', '按下掷出'], ['the other button looses a red light that bursts where it strikes', '另一键射出一道命中即炸的红光']);
cast(';', ['hold to make it, let go to throw', '按住凝聚，松开掷出'], ['hold on for its four lines, and it is unbound, nearly twice the size', '一直按住念完四句咒文，它便解除束缚，体积近乎翻倍']);
cast(';', ['hold, then press 1 or 2 for the Shrine, 3 for the Open Shrine', '按住，再按 1 或 2 展开御厨子，按 3 展开无壁御厨子'], ['with 4 held, the wheel makes it wider or narrower', '按住 4 时，滚轮可调整领域大小']);
cast(';', ['click to stop time, drag the line, let go to cut', '点击停止时间，拖出一线，松开即斩'], ['hold the other button for a barrage of black cuts, faster and faster, that drive back what they strike', '按住另一键放出越来越快的黑斩连击，击退命中的目标']);
cast(';', ['press to stop time, hold to wind it back, press again to let it go', '按下停止时间，按住倒转时间，再按一次恢复流动'], ['the right button, your stand\'s blow', '右键：替身出拳'], ['held, its rush', '按住：替身连打']);
cast(';', ['hold through the four lines to summon him', '按住直到念完四句咒文，将他召唤出来'], ['let go sooner and nothing comes', '提前松开则什么也不会来'], ['bring him down to make him yours', '击倒他，他便归你所有'], ['once tamed, press 0 to take him', '调伏之后，按 0 选中他'], ['the right button switches rituals', '右键可切换仪式']);
cast(';', ['hold through the three lines to call her', '按住直到念完三句咒文，将她召来'], ['let go sooner and nothing comes', '提前松开则什么也不会来'], ['bring her down before she fells you', '在她击倒你之前击倒她']);
cast(';', ['hold through the three lines to call him', '按住直到念完三句咒文，将他召来'], ['let go sooner and nothing comes', '提前松开则什么也不会来'], ['strike him hard while he holds his blade up, and it breaks', '趁他高举刀刃时狠狠打他，刀刃就会碎裂']);
cast(';', ['hold through the three lines to call him', '按住直到念完三句咒文，将他召来'], ['let go sooner and nothing comes', '提前松开则什么也不会来'], ['strike him hard while he has you, while he kneels or while he holds his great club up, and it breaks', '趁他抓住你、跪下或高举巨棒时狠狠打他，棍棒就会碎裂'], ['stand between the rings', '站在光环之间'], ['be out from before the club', '别站在棍棒前面']);

// ---- what each spell does, said plainly (spells.js `does`): under the bar as it is taken in hand, and on its page ----
Object.assign(WORDS, {
  'Hold and look around to write up to eight rune rings on the ground.': '按住并环顾四周，在地面写下最多八个符文之环。',
  'Let go: a rock pillar rises from each ring, chases your target and throws it.': '松开：每个环中升起一根岩柱，追击你的目标并将其击飞。',
  'The pillars stay standing until something breaks them.': '岩柱会一直立着，直到被打碎。',
  'Hold: a wall of light stands in front of you and turns with your view.': '按住：一面光之屏障立在你面前，并随你的视线转动。',
  'It blocks blows, cuts, fire and grabs; only the biggest attacks break it.': '它能挡下打击、斩击、火焰和抓取；只有最强的攻击才能打破它。',
  'Right button: a sphere of light all around you.': '右键：在你周围升起一个光之球。',
  'Hold and turn your view to grab the air and stretch it; your target is dragged along.': '按住并转动视线，抓住空间将它拉长；你的目标会被一起拖走。',
  'Let go to snap it forward. Stretched too far, it shatters and blasts everything near.': '松开让它向前弹出。拉得太过，它会碎裂并炸开周围的一切。',
  'Right button, held then released: Thin Ice Breaker, a punch that breaks the air.': '按住右键再松开：薄冰碎，一记击碎空间的拳。',
  'Hold, then press 1, 2 or 3 to choose a Shrine. Let go without choosing and nothing happens.': '按住，再按 1、2 或 3 选择御厨子。不选就松开则什么也不会发生。',
  '1 and 2 close a dome around you: everything inside is cut again and again.': '1 和 2 会在你周围合上结界：里面的一切都会被反复斩切。',
  '3 has no dome: black cuts strike your enemy anywhere on the map.': '3 没有结界：黑斩会击中地图上任何位置的敌人。',
  'Hold: time nearly stops while you draw small circles in the air.': '按住：时间几乎停止，你可以在空中画出小法阵。',
  'Let go: each circle fires a homing beam at what you were looking at.': '松开：每个法阵向你注视的目标射出一道追踪光束。',
  'Right button: the great Zoltraak, one huge beam that goes through buildings.': '右键：大佐尔特拉克，一道贯穿建筑的巨大光束。',
  'Hold: a dark point opens where you aim and pulls ground, stones and trees into a ball.': '按住：瞄准处张开一个暗点，把地面、石块和树木吸成一个球。',
  'Let go: the ball falls and crushes what is under it.': '松开：球落下，压碎下方的一切。',
  'Right button, held: draw a path for it to follow.': '按住右键：为它画出一条行进路线。',
  'Press: a cone of force throws back everything in front of you.': '按下：一道锥形冲击把你面前的一切击退。',
  'Right button: a fast red shot that follows your target and bursts where it hits.': '右键：一发追踪目标的高速红光，命中即炸。',
  'Red hitting Blue makes a Hollow Purple.': '赫击中苍，便成为虚式「茈」。',
  'Press: everything stops for eight seconds, and only you can move.': '按下：一切停止八秒，只有你能行动。',
  'Hold to rewind: what was broken is repaired. Press again to let time go.': '按住倒转时间：被破坏的东西会复原。再按一次让时间恢复流动。',
  'Right button: your stand punches; hold it for a rush of blows.': '右键：替身出拳；按住则是连打。',
  'Click: time stops. Drag a line across the screen and let go to cut.': '点击：时间停止。在画面上拖出一条线，松开即斩。',
  'Everything the line crosses is cut in two: hills, buildings, and Mahoraga for a while.': '线划过的一切都会被一分为二：山丘、建筑，魔虚罗也会暂时被斩开。',
  'Right button, held: a barrage of black cuts that pushes your target back.': '按住右键：一阵黑斩连击，把目标击退。',
  'Hold until the blue light and the red light become one, then let go to throw it.': '按住直到蓝光与红光合而为一，然后松开掷出。',
  'It flies straight ahead and erases everything it passes through.': '它笔直向前飞去，抹去所经之处的一切。',
  'Keep holding through its four lines and it is nearly twice as large.': '一直按住念完四句咒文，它的体积近乎翻倍。',
  'Hold through the four lines to summon him. He hunts you.': '按住直到念完四句咒文，将他召唤出来。他会追杀你。',
  'He adapts to each kind of attack he survives: change attack when his wheel turns.': '他会适应每一种没能杀死他的攻击：法轮一转，就换一种攻击。',
  'Defeat him and he is yours: after that he fights at your side.': '击败他，他便归你所有：此后他会与你并肩作战。',
  'Hold through the three lines to call her: a boss fight begins.': '按住直到念完三句咒文，将她召来：首领战就此开始。',
  'She turns to ash and reappears behind or around you, cutting with fire each time.': '她化作灰烬，再出现在你身后或四周，每次都挥出火焰斩击。',
  'The ground burns where her flames fall. Bring her life down and her domain closes over the map.': '她的火焰落下之处，地面会燃烧。削减她的生命，她的领域便会笼罩整张地图。',
  'Hold through the three lines to call him: a boss fight begins.': '按住直到念完三句咒文，将他召来：首领战就此开始。',
  'His treasury flies at you from seals on every side, and his chains hold you in place.': '他的宝物从四面八方的封印中向你射来，他的锁链会把你定在原地。',
  'Hit him hard while he raises his blade, and it breaks.': '趁他高举刀刃时狠狠打他，刀刃就会碎裂。',
  'His briar whips you, grabs you and drags you in; while he holds you, he heals.': '他的荆棘会抽打你、缠住你并把你拖过去；抓着你的时候，他会恢复生命。',
  'Hit him hard while he holds you, kneels or raises his great club, and it breaks.': '趁他抓住你、跪下或高举巨棒时狠狠打他，巨棒就会碎裂。',
  'Hold through the words to call her: a boss fight begins.': '按住直到念完咒文，将她召来：首领战就此开始。',
  'In her ballroom she hides among the dancers: the one with red eyes is her.': '在她的舞厅里，她藏身于舞者之中：红眼的那个就是她。',
  'Hit her when she bows or lands. Nothing hurts her inside her sphere of blood.': '趁她行礼或落地时出手。她在血球之中时，什么都伤不到她。',
  'Hold to grow a ball of fire, let go to throw it.': '按住让火球变大，松开掷出。',
  'It bursts where it lands and sets fire to anything that can burn.': '它在落点炸开，点燃一切可燃之物。',
  'Wind spreads fire. Frost puts it out.': '疾风会助长火势。冰霜能将它扑灭。',
  'Hold to pour cold where you aim.': '按住，向瞄准处倾泻寒气。',
  'It puts out fire and freezes water hard enough to walk on.': '它能扑灭火焰，并把水冻到可以行走的程度。',
  'Hold for a wider gust, let go to throw it.': '按住让风更宽，松开掷出。',
  'It flattens grass, strips leaves and drives fire forward.': '它会吹倒草、刮落树叶，并把火势向前推进。',
  'Hold to pour it where you aim.': '按住，向瞄准处倾泻。',
  'Burnt or frozen ground grows back, with long grass and flowers.': '被烧焦或冻结的土地会重新生长，长出长草和花朵。',
  'Hold until the circles in the sky are complete: everything under them is destroyed.': '一直按住，直到空中的法阵完成：其下的一切都会被摧毁。',
  'Let go too soon and nothing happens.': '松开太早则什么也不会发生。',
  'Hold: a black hole stays open where you aim and swallows whatever is near.': '按住：瞄准处的黑洞保持张开，吞噬附近的一切。',
  'Let go: it shuts and throws everything back out.': '松开：它闭合，并把一切抛射出来。',
  'Hold: a whirlwind comes down and follows where your staff points.': '按住：一道旋风降下，并跟随法杖所指的方向。',
  'Let go to leave it where it is.': '松开，让它留在原地。',
  'Hold: a sun forms over your staff and lifts you into the sky.': '按住：法杖上方凝成一轮太阳，把你托上天空。',
  'Look where it should go, then let go to throw it.': '看向它该去的地方，然后松开将它掷出。',
  'Hold: a red hole opens in the sky and pulls up everything under it, enemies included.': '按住：天空张开一个红色的洞，把下方的一切连同敌人一起吸上去。',
  'Let go: it shuts and throws everything back down.': '松开：它闭合，并把一切扔回地面。',
});

// ---- the boards of the five: who has won each fight best, on Patch (boards.js) ----
Object.assign(WORDS, {
  'Leaderboard': '排行榜',
  'Leaderboards': '排行榜',
  'The best wins over each boss, and over the rival': '每位首领以及对手的最佳通关',
  'Fight the rival again': '再次挑战对手',
  'Reading the board…': '正在读取排行榜……',
  'The board could not be read just now': '暂时无法读取排行榜',
  'No one has won this fight on Patch yet': 'Patch 上还没有人赢下这场战斗',
  'Leaderboards appear when playing on Patch': '在 Patch 上游玩时才会显示排行榜',
  'Sign in with Patch to post your score': '登录 Patch 以上传你的分数',
  'Posting your score…': '正在上传你的分数……',
  'Your score could not be posted just now': '暂时无法上传你的分数',
  'Player': '玩家', 'Grade': '评级', 'Score': '分数', 'Life lost': '损失生命', 'Hits': '受击',
  'with Mahoraga': '有魔虚罗助战',
  'Score out of 1000': '满分 1000 分', '200 for the win': '获胜得 200 分', 'up to 400 for life kept': '保住生命最多 400 分', 'up to 400 for speed': '速度最多 400 分',
  'half of both with Mahoraga at your side': '有魔虚罗助战时后两项减半',
  'a new best': '新纪录',
  '1 player has won this fight': '已有 1 名玩家赢下这场战斗',
  '1 player': '1 名玩家',
});

// ---- the Unlimited Void and Astral Firmament (void.js, cosmos.js) ----
Object.assign(WORDS, {
  'Unlimited Void': '无量空处',
  'Astral Firmament': '星穹领域',
  'A domain rises about you. The Shrine: everything inside is cut over and over; its third kind has no walls and covers the whole map. The Unlimited Void: every enemy inside freezes and slowly wears down. Astral Firmament: auroras and nebulae follow you while homing stars and eight constellations strike your foes.': '领域在你周围升起。御厨子：其中的一切被反复斩切；第三种没有墙壁，覆盖整张地图。无量空处：其中的每个敌人都会僵住，并慢慢被消磨。星穹领域：极光与星云随你而行，追踪星辰与八大星座共同攻击敌人。',
  'Hold, then press 1, 2, 3, 4 or 5 to choose a domain. Let go without choosing and nothing happens.': '按住，再按 1、2、3、4 或 5 选择领域。不选就松开则什么也不会发生。',
  '4 opens the Unlimited Void: enemies inside freeze and slowly take damage, except anyone touching you.': '4 展开无量空处：里面的敌人会僵住并持续受到伤害，正在接触你的除外。',
  'Let go right after pressing 4 for a split-second Void: enemies are stunned for a moment, and it is ready again sooner.': '按下 4 后立刻松开，展开一瞬的无量空处：敌人会短暂失神，且更快就能再次使用。',
  '5 opens Astral Firmament: stars pursue your enemies and eight constellations appear as you travel. Aim and click or fly near one to unleash its attack.': '5 展开星穹领域：星辰追踪敌人，八大星座随你的旅程显现。瞄准并点击，或飞近星座，即可释放其攻击。',
  'The Helix Nebula strikes from the sky. The Pillars of Creation close around your target before the domain ends.': '螺旋星云从天而降发起攻击。领域结束前，创生之柱会合拢包围你的目标。',
  'Orion · Arrow of Orion — click to unleash': '猎户座 · 猎户之箭 — 点击释放',
  'Ursa Major · Weight of the Seven Stars — click to unleash': '大熊座 · 七星重力 — 点击释放',
  'Cassiopeia · Crown of Nova — click to unleash': '仙后座 · 新星之冠 — 点击释放',
  'Scorpius · Sting of Antares — click to unleash': '天蝎座 · 心宿之刺 — 点击释放',
  'Lyra · Echo of Vega — click to unleash': '天琴座 · 织女星回响 — 点击释放',
  'Cygnus · Wings of Deneb — click to unleash': '天鹅座 · 天津四之翼 — 点击释放',
  'Aquila · Dive of Altair — click to unleash': '天鹰座 · 牛郎星俯冲 — 点击释放',
  'Lyra': '天琴座',
  'Cygnus': '天鹅座',
  'Aquila': '天鹰座',
  'Echo of Vega': '织女星回响',
  'Wings of Deneb': '天津四之翼',
  'Dive of Altair': '牛郎星俯冲',
  'Draco · Breath of Draco — click to unleash': '天龙座 · 星龙吐息 — 点击释放',
  'Falling Stars': '陨星',
  'Helix Nebula': '螺旋星云',
  'Pillars of Creation': '创生之柱',
  'Arrow of Orion': '猎户之箭',
  'Seven Stars': '七星',
  'Crown of Nova': '新星之冠',
  'Sting of Antares': '心宿之刺',
  'Breath of Draco': '星龙吐息',
});
cast(';', ['hold, then press 1 or 2 for the Shrine, 3 for the Open Shrine, 4 for the Unlimited Void, 5 for Astral Firmament', '按住，再按 1 或 2 展开御厨子，按 3 展开无壁御厨子，按 4 展开无量空处，按 5 展开星穹领域'], ['with 4 held, the wheel makes it wider or narrower', '按住 4 时，滚轮可调整领域大小']);

/** What has a number or a name in it: [what it looks like, what it is said as (m: what was found; t: says a piece)]. */
export const RULES = [
  [/^(\d+) points$/, (m) => `${m[1]} 分`],
  [/^your best is (\d+)$/, (m) => `你的最佳成绩是 ${m[1]} 分`],
  [/^Your best: (\d+) \(([SABCD])\)$/, (m) => `你的最佳成绩：${m[1]} 分（${m[2]}）`],
  [/^best (\d+) \(([SABCD])\)$/, (m) => `最佳 ${m[1]} 分（${m[2]}）`],
  [/^Time (\d+:\d\d\.\d)$/, (m) => `用时 ${m[1]}`],
  [/^Life lost (\d+)%$/, (m) => `损失生命 ${m[1]}%`],
  [/^Hits taken (\d+)$/, (m) => `受击 ${m[1]} 次`],
  [/^Victory (\d+)$/, (m) => `获胜 ${m[1]}`],
  [/^Life kept (\d+)$/, (m) => `保住生命 ${m[1]}`],
  [/^Speed (\d+)$/, (m) => `速度 ${m[1]}`],
  [/^#(\d+) of (\d+) players?$/, (m) => `第 ${m[1]} 名，共 ${m[2]} 名玩家`],
  [/^(\d+) players have won this fight$/, (m) => `已有 ${m[1]} 名玩家赢下这场战斗`],
  [/^(\d+) players$/, (m) => `${m[1]} 名玩家`],
  [/^Cooldown (\d+) s$/, (m) => `冷却 ${m[1]} 秒`],
  [/^right button (\d+) s$/, (m) => `右键 ${m[1]} 秒`],
  [/^The game is running on built-in graphics \((.+)\)\. If your computer also has a dedicated graphics card, it is not being used(\.?)$/, (m) => `游戏正在用集成显卡（${m[1]}）运行。如果你的电脑还有独立显卡，它没有被用上${m[2] ? '。' : ''}`],
  [/^The game is running on your slower graphics card \((.+)\), not your (.+) card(\.?)$/, (m) => `游戏正在用较慢的显卡（${m[1]}）运行，而不是你的 ${m[2]} 显卡${m[3] ? '。' : ''}`],
  [/^The rival is back in (\d+)$/, (m) => `对手将在 ${m[1]} 秒后归来`],
  [/^Call (.+) again$/, (m, t) => `再次召唤${t(m[1])}`],
  [/^Quality: (\w+)$/, (m, t) => `画质：${t(m[1])}`],
  [/^auto \((\w+)\)$/, (m, t) => `自动（${t(m[1])}）`],
  [/^(\d): (.+)$/, (m, t) => `${m[1]}：${t(m[2])}`],
  [/^(\d+) of them, so far\.$/, (m) => `目前共 ${m[1]} 个。`],
  [/^(\d+) m$/, (m) => `${m[1]} 米`],
  [/^Dash; upward with (.+) held$/, (m) => `冲刺；按住 ${m[1]} 可向上`],
  [/^(.+), held$/, (m) => `按住 ${m[1]}`],
  [/^(\S+) tapped$/, (m) => `轻按 ${m[1]}`],
  [/^(\S+) held$/, (m) => `按住 ${m[1]}`],
  [/^— (.+)$/, (m, t) => `—— ${t(m[1])}`],
];

// ---- Limitless: Blue and Red in one spell (spells.js, gojo.js) ----
Object.assign(WORDS, {
  'Limitless': '无下限',
  'Blue pulls everything in. Red throws everything off. Two halves of one spell: bring them together and they make a Hollow Purple.': '苍把一切吸进来，赫把一切推出去。同一个法术的两半：让它们相遇，便成为虚式「茈」。',
  'Left button is Blue, right button is Red; a click and a hold do different things': '左键是苍，右键是赫；点按和按住各有不同效果',
  'Left click: Blue pulls your target to you, or pulls you to where you aim.': '点按左键：苍把目标拉到你面前；没有目标时，把你拉到瞄准之处。',
  'Left hold: a point of gravity grows where you aim and crushes what it catches. Let go: it collapses.': '按住左键：瞄准之处出现一个不断增大的引力点，碾碎被它抓住的一切。松开：它向内坍缩。',
  'Right click: a fast red shot that follows your target and bursts where it hits.': '点按右键：射出一道追踪目标的高速红光，命中处炸开。',
  'Right hold: the world goes dark as a red orb gathers. Let go: it blasts away everything in front of you.': '按住右键：世界渐渐变暗，一颗红色光球在聚集。松开：它把你面前的一切轰飞。',
  'held 9 s': '按住 9 秒', 'held 7 s': '按住 7 秒', 'Blue 2 s, held 9 s': '苍 2 秒，按住 9 秒', 'Red 3 s, held 7 s': '赫 3 秒，按住 7 秒',
  'Blue ready': '苍 就绪', 'Red ready': '赫 就绪',
  'Pull them in with Blue. Blow them away with Red. Do both at once if you dare.': '用苍把他们拉过来，用赫把他们轰出去。有胆量就两个一起用。',
});
RULES.unshift([/^Blue (\d+) s$/, (m) => `苍 ${m[1]} 秒`], [/^Red (\d+) s$/, (m) => `赫 ${m[1]} 秒`]);
// (Limitless, its second round: the wheel, and the two made one)
Object.assign(WORDS, {
  'Left hold: a point of gravity grows where you aim and crushes what it catches. The wheel moves it nearer or farther. Let go: it collapses.': '按住左键：瞄准之处出现一个不断增大的引力点，碾碎被它抓住的一切。滚轮让它靠近或远离。松开：它向内坍缩。',
  'Red hitting a held Blue makes a Hollow Purple: a huge sphere that erases everything inside it.': '赫击中按住的苍，便成为虚式「茈」：一个巨大的球体，抹去其中的一切。',
});
RULES.unshift([/^Blue (\d+) m$/, (m) => `苍 ${m[1]} 米`]);
// (Limitless, what Mahoraga learns of each of its five uses)
Object.assign(WORDS, { 'Blue: Pull': '苍：牵引', 'Blue: Crush': '苍：碾压', 'Red: Shot': '赫：射击', 'Red: Blast': '赫：轰击', 'Great Hollow Purple': '大虚式「茈」' });
// (what is said while the game loads: launch.js `TIPS`)
Object.assign(WORDS, {
  'Tab opens the spell book. Click a spell to put it on your bar.': '按 Tab 打开法术书。点击法术即可放到你的法术栏上。',
  'To fly, hold Space and tap Shift. Each dash lifts you, and you glide between dashes.': '想要飞行，按住空格并连按 Shift。每次冲刺都会把你托起，冲刺之间你会滑翔。',
  'Shift dashes. Keep it held to sprint.': 'Shift 冲刺。按住不放则奔跑。',
  'The mouse wheel or the number keys change your spell.': '用鼠标滚轮或数字键切换法术。',
  'Many spells do one thing on a click and another when held. Try both mouse buttons.': '许多法术点按是一种效果，按住又是另一种。两个鼠标键都试试。',
  'Limitless: the left button is Blue, the right button is Red. Shoot Red into a held Blue for a Hollow Purple.': '无下限：左键是苍，右键是赫。把赫射进按住的苍，便成为虚式「茈」。',
  'While you hold Blue, the mouse wheel moves it nearer or farther.': '按住苍的时候，鼠标滚轮可以让它靠近或远离。',
  'Mahoraga adapts to every attack he survives. Change spell when his wheel turns.': '魔虚罗会适应他撑过的每一种攻击。他的法轮转动时，就换一个法术。',
  'Press the middle mouse button to lock your view on an enemy.': '按下鼠标中键，把视角锁定在敌人身上。',
  'V changes the camera view.': 'V 切换镜头视角。',
  'R puts the map back as it was.': 'R 把地图恢复原样。',
  'Domain Expansion: hold it, then press 1, 2, 3, 4 or 5 to choose which domain opens.': '领域展开：按住它，再按 1、2、3、4 或 5 选择展开哪一个领域。',
  'Cleave: click, then drag a line across the screen. Time stops while you draw.': '捌：点按后在屏幕上拖出一条线。你画线的时候，时间会停下。',
  'Defeat Mahoraga once and he fights at your side.': '打败魔虚罗一次，他就会在你身边作战。',
  'P or Esc pauses the game and opens the settings.': 'P 或 Esc 暂停游戏并打开设置。',
  'Buildings, trees and the ground itself can be destroyed.': '建筑、树木，连地面本身都可以被破坏。',
});

// ---- the Shared Burden (burden.js): his wheel carried for him, and he called as their protector ----
Object.assign(WORDS, {
  'Shared Burden': '共担重负',
  'You carry Mahoraga\'s wheel for him. While you do, every hit a boss lands on him hurts you instead, and he still learns from it. A blow that would kill him outright costs you half your life. Once he has adapted to it, he can take it himself.': '你替魔虚罗背负他的法轮。背负期间，首领打在他身上的每一击都改由你承受，而他照样从中学习。本会将他一击毙命的攻击，要你付出一半生命。等他适应之后，他就能自己扛下。',
  'Click: you carry his wheel. Boss damage to Mahoraga goes to you instead, and he adapts to it.': '点击：你背起他的法轮。首领对魔虚罗造成的伤害改由你承受，他也随之适应。',
  'A blow that would kill him in one hit costs you half your life. Anything else costs you the same share of your life as it would have cost him.': '本会将他一击毙命的攻击，要你付出一半生命。其余攻击，他本会失去多少比例的生命，你就失去多少比例。',
  'Click again to give the wheel back. It also drops if you are knocked down.': '再点一次归还法轮。你被击倒时，法轮也会脱手。',
  'Hold the right button: Mahoraga dashes in front of where you aim and takes every hit meant for you, for as long as you hold it.': '按住右键：魔虚罗冲到你瞄准的方向前方，只要你按住不放，他就替你挡下所有冲你来的攻击。',
  'Turn your view to move him. Let go, and he dashes back at your enemy.': '转动视角即可移动他。松开后，他会冲回去攻击你的敌人。',
  'A grab aimed at you catches him instead: your guard drops and it goes on cooldown.': '冲你来的抓取会抓住他：你的守护随之解除，法术进入冷却。',
  'Defeat Mahoraga first: this spell needs him at your side': '先击败魔虚罗：此术需要他在你身边',
  'Call Mahoraga to your side first': '先把魔虚罗召到身边',
  'Click: give the wheel back': '点击：归还法轮',
  'Click: carry his wheel, and take his damage for him': '点击：背起他的法轮，替他承受伤害',
  'He is protecting you': '他正在守护你',
  'Hold the right button: he guards where you aim': '按住右键：他守在你瞄准的方向',
  'Carry his wheel before the blow that would kill him. Give it back before it kills you.': '在致命一击落到他身上之前背起他的法轮。在它要了你的命之前还回去。',
});
cast(';', ['click to carry his wheel, click again to give it back', '点击背起他的法轮，再点一次归还'], ['hold the other button and he guards where you aim', '按住另一键，他便守在你瞄准的方向']);
RULES.unshift([/^He can protect you again in (\d+) s$/, (m) => `${m[1]} 秒后他才能再次守护你`]);
