// Tool/FX and UI pixel sprite grids and palettes.
export const TOOL_PALETTE: Record<string, string> = {
  "0": "#1e1b18",
  "1": "#3159a6",
  "2": "#432710",
  "3": "#4572c3",
  "4": "#5682d5",
  "5": "#6e3e17",
  "6": "#6f5222",
  "7": "#76a1eb",
  "8": "#844931",
  "9": "#878688",
  "k": "#1d2a1c",
  "K": "#0a1409",
  "w": "#fffdf2",
  "y": "#ffd24a",
  "Y": "#e0a020",
  "r": "#e05040",
  "R": "#a02c28",
  "b": "#7eb4f0",
  "B": "#3a78a0",
  "s": "#8a5a32",
  "S": "#5a3a20",
  "n": "#b09870",
  "d": "#145028",
  "e": "#2f7a38",
  "g": "#3a9848",
  "t": "#6ec848",
  "l": "#8ae05e",
  "P": "#fff4b0",
  "a": "#fbf6dc",
  "q": "#e2d9b4",
  "A": "#895120",
  "C": "#aebef8",
  "D": "#af7132",
  "E": "#b1b1b3",
  "F": "#cc7849",
  "G": "#ccccce",
  "H": "#d7a052",
  "I": "#d7b55c",
  "J": "#de8c5d",
  "L": "#e1e1e5",
  "M": "#e79868",
  "N": "#f4f4f4",
  "O": "#fae19a",
  "Q": "#fcc393",
  "T": "#ffffff"
};

export const TOOL_SPRITES: Record<string, string[][]> = {"scissors":[["................................","................................",".....................0..........","....................0N0.........","....................0G0.........","...................0G0..........","..................0NG0....0.....","..................0GG0...0N0....",".................0NG0..00GG0....",".................0EG0.0NGG0.....","................0NEN00NGG0......","................0EE00NEG90......","................0EE0EEE00.......","...............0NENEEE00........",".............00E2HAEE0..........","............0OEE95E00...........","............0HA00EE0............","..........00D5D00OG0............",".........0HD5000AHA0............","........0HDAA0.0DDD0............",".......0HDA50.0HD50.............","......0HDA50.0HD50..............",".....0DDDA0..0DD50..............","....05DDA0..0DD50...............",".....0550..0HDA0................","......00...0DDA0................","..........0DD50.................","..........0D50..................","...........050..................","............0...................","................................","................................"],["................................","................................","................................","......................0.........",".....................0N0........","....................0GG0.0......","...................0NG0.0N0.....","...................0GG00GG0.....","..................0NG0NGG0......",".................00EG0GGG0......","................0NEN0NEG90......","................0EE00EE00.......","................0EE0EE0.........","...............0NEN0E0..........",".............00E2HAEE...........","............0OEE95E0............","............0HA00EE0............","............05D00OG0............","...........0DD00AHA0............","..........0HDA0DDD0.............",".........0HDA0HD50..............","........0HDA0HD50...............",".......0HDA00DD50...............","......0DDD0HDD50................",".....05DDA0DDA0.................","......0550DDDA0.................",".......000D550..................",".........0500...................","..........0.....................","................................","................................","................................"],["................................","................................","................................",".......................0........","......................0N0.......","......................0N00......",".....................0N0G0......","...................00NG0G0......","..................0NGG0G0.......","..................0EG0G90.......",".................0NEG0G0........",".................0EEN00.........","................0EE00E0.........","...............0NEN000..........","...............E2HAEE...........",".............00E95E0............","............0OE0EEE0............","............0HH0OG0.............","...........00D0AHA0.............","..........0HD00DDD0.............","..........0D0HHD50..............",".........0H0DD500...............",".........00DD550................","........00HDA00.................",".......000DDA0..................","......00DD500...................",".......0050.....................","........050.....................",".........0......................","................................","................................","................................"],["................................","................................","......................0.........",".....................0N0........",".....................0G0........","...................00G0...0.....","..................0NG0...0N0....","..................0GG0..0GG0....",".................0NG0..00G0.....",".................0EG0.0NG0......","................0NEN00NGG0......","................0EE00NEG90......","................0EE0EEE00.......","...............0NEN0EE0.........",".............00E2HAEE0..........","............0OEE95E0............","............0HA00EE0............","..........00D5D00OG0............",".........0HD5000AHA0............","........0HDAA0.0DDD0............","........0DA50.0HD50.............",".......0HA50.0HD50..............","......0HDA0.00DD50..............","......0DDA00DD500...............",".....05DD00HDA0.................","......05500DDA0.................",".......000DD50..................",".........0D50...................","..........050...................","...........0....................","................................","................................"]],"clip":[["..l.....",".ltl....",".ltel...",".teel...",".teed...","..edd...","...d....","........"],["........","...ll...",".ltteel.",".lteed..","..ted...","...d....","........","........"],["........","....d...","...dde..","...deet.","...leet.","....ltl.",".....l..","........"],["........","....d...","..det...",".deetl..",".leetl..","...ll...","........","........"]],"hand":[["....................SQQ.........","...................SMQQQQ.......","..................SFQQQQQQQ.....",".................EDQQQQQQQQQ....",".................8QQQQQQQQQQQ...","................8MQQQQQQQQQQMQ..","..............a8QQQQQQQQQQQMMMQ.",".............SsQQQQQQQQQQQMMMS..","...........S5MQQQQQQQQQQQMMMS...",".........SSMQQQQQQQQQQQQMMMS....","........SMQQQQQQQQQQQQQQMMS.....","......S5QQQQQQQQQQQQQQQQMMS.....",".....SQQQQQQQQQQQQQQQQQQJS......","....SQQQQQQQQQQQQQQQQQQQJS......","...6MQQMQQQQQQQQQQQQQQQQJS......","..SMQQDQQQMQQQQQQQQQQQQQJ2......",".SFQQsQQQJMQQQQQQQQQQQQMS.......",".SQQsJQQQsQQQQMMJJQQQQQMS.......",".SQFDQQMsQQQQMMFSDMQQQMMS.......","SMQsQQQ8JQQQMMSS8SMQQQMS........","SMJDQQJDQQQMJS...SQQQMJS........","SMsMQQsQQQMMS...s8QQQJS.........","SMsMQJsQQMMS....SQQQM8S.........","SJsMM8QQQJS....SQQQMJS..........",".SMMM8QQMJS...sFQMMJS...........",".SMMM8QQJS....SQMQQS............",".SQQsMMMJS....SMQQS.............",".SQM5QMMS.....SFOS..............","..SSSQQMS......S2...............","....SQQS........................",".....SS.........................","................................"],["....................SQQ.........","...................SMQQQQ.......","..................5MQQQQQQQ.....",".................SJQQQQQQQQQ....","................SFQQQQQQQQQQQ...","................5QQQQQQQQQQQMQ..","...............8QQQQQQQQQQQMMMa.",".............S8QQQQQQQQQQQMMMS..","...........S5MQQQQQQQQQQQMMMS...",".........SSMQQQQQQQQQQQQMMMS....","........SMQQQQQQQQQQQQQQMMS.....","......S8QQQQQQQQQQQQQQQQMMS.....",".....SQQQQQQQQQQQQQQQQQQMS......","....SQQQQQQQQQQQQQQQQQQQMS......","...5QQMMQQQQQQQQQQQQQQQQJS......","..SQQJMQQQMQQQQQQQQQQQQQJS......",".SMQQDQQQJQQQQQQQQQQQQQMS.......",".SQQsQQQMQQQQQQMMMQQQQQMS.......",".8MsQQQJDQQQQMMDDMQQQQQJS.......","SQMsQQMAQQQQQsSSSJQQQQMS........","SQsQQQAQQQQMSS...SQQQQJ6........","5JsQQFMQQQMS.....sQQQMS.........","SJ8MMsQQQQnS....SQQQMDS.........",".S8MMsQQQMS....SQQQMMS..........",".SSJJ8MMMMS...SMMMMMS...........","..SJJ8MMMMS...SMQQQS............","...SMFMMMMS...SMQQS.............","....SM8MMMMS..SFQS..............",".....SSDMMMS...SS...............",".......SSMMS....................",".........SS.....................","................................"],["....................SQQ.........","...................SMQQQQ.......","..................SMQQQQQQQ.....",".................nJQQQQQQQQQ....",".................5QQQQQQQQQQQ...","................8MQQQQQQQQQQMQ..","...............5QQQQQQQQQQQMMMQ.",".............Q5MQQQQQQQQQQMMMM6.","............S8QQQQQQQQQQQMMMMS..","..........SSQQQQQQQQQQQQQMMMS...","........S8MQQQQQQQQQQQQQMMMS....",".......5MQQQQQQQQQQQQQQMMMS.....",".....S5MQQQQQQQQQQQQQQQMMS......","....SQQQQQQQQQQQQQQQQQQMDS......","...5QQQQQQQQQQQQQQQQQQQMS.......","..5QQQQQQQQQQQQQQQQQQQQMS.......",".SQQQMQQQQQQQQQQQQQQQQQMS.......",".SMQMQQQMQQQQQQQQQQQQQQMS.......",".SMMMQQMQQQQQQQQQQQQQQQMS.......",".8MFMQQMQQQQMQQQQQQQQQQMS.......",".8MsMMMMQQQMQQQQQQQMQQQMS.......",".8MsMMsMMQMQQQQQQMJFQQMMS.......",".5MsMMsMMMMMQQQQMM8sQQMMS.......",".SJsMMsMMMsMMMMMMS8MMMMMS.......",".SF8MMsMMMsMMMMM5S8MMMMS........","..S8MMsMMMsMMMM8SDsMMMMS........","...2JM8MMMsMMMM8DJsMMMS.........","....SJ8MMMsMMMJDJJ8MMS..........",".....S2FMMsMMMMMMssFS...........",".......SFMsMMMMMJSS2............","........SSSSFFJsS...............","............6686................"],[".....................8Qq........","....................8MQQQQ......","...................SMQQQQQQQ....","..................5MQQQQQQQQQ...",".................5MQQQQQQQQQQQ..","................5MQQQQQQQQQQQMM.","...............SMQQQQQQQQQQQMMMs","..............5MQQQQQQQQQQQMMMS.","............S8MQQQQQQQQQQQMMMS..","..........S5MQQQQQQQQQQQQMMMS...",".........5MQQQQQQQQQQQQQMMMS....",".......SsQQQQQQQQQQQQQQQMMM2....","......8MQQQQQQQQQQQQQQQQMMS.....","....SsQQQQQQQQQQQQQQQQQQM8S.....","...5QQQQQQQQQQQQQQQQQQQQMS......","..SQQQQQQQQQQQQQQQQQQQQQJS......","..5MQMQQQQQQQQQQQQQQQQQQMS......","..SMMMQQQMQQQQQQQQQQQQQQMS......","..SMMMQQMQQQQJQQQQQQQQQQMS......","..SMsMMQMQQQMQQQQQQQQQQQMS......","..SMDMMJMQQQMQQQQQQMMQQQMS......","..5MsMM8MMMMMQQQQQFMFQQMMS......","..8MsMM8MMMFMMQQMFJ8sMMMMS......","..SJ8MM8MMMsMMMMJ8S8FMMMS.......","...S8MM8MMMsMMMMM588MMMMS.......","...SsMMsMMMsMMMMDsM8MMMS........","....5FJsMMMsMMMMDMM8MMMS........",".....SS8MMMsMMMMJMM5JMS.........",".......SsJMsMMMMMM5SSS..........","........SSSSDMMMFS8.............","............SSSS2...............","................................"]],"patch":[["................","................","......ltl.......",".....lttel.l....","....ltteeltel...","....ltgeeltel...","...ltgeedteel...","...tgeeddteed...","...tgeddddged...","....ddddSsdd....","....sSssSssS....",".....SssSs......","................","................","................","................"],["......ltl.......",".....lttel.l....","....ltteeltel...","....ltgeeltel...","...ltgeedteel...","...tgeeddteed...","...tgeddddged...","....ddddSsdd....","....sSssSssS....",".....Sd.dSs.....",".....d.S..s.....","......S.........","................","................","................","................"]],"dirt":[["sS","Ss"],[".S.","sSs",".s."],["S.",".s"]],"toolbox":[["......","......",".kkkk.","kSnnSk","kkkkkk","kssssk","kSsSSk",".kkkk."],["......",".kkkk.","kSnnSk",".kkkk.","kkkkkk","kssssk","kSsSSk",".kkkk."],["......","kKnnKk","kKy.Kk","kkkkkk","kssssk","kSsSSk","kSSSSk",".kkkk."]],"arrow":[["k...........","kk..........","kwk.........","kwwk........","kwwwk.......","kwwwwk......","kwwwwwk.....","kwwwwwwk....","kwwwwkkkk...","kwkwwk......","kk.kwwk.....","...kwwk.....","....kk......"]],"off":[["................................","................................","................................","........00......................","........0T0.....................","........0TT0....................","........0TTT0...................","........0TTTT0..................","........0TTTTT0.................","........0TTTTTT0................","........0TTTTTTT0...............","........0TTTTTTTT0..............","........0TTTTTTTTT0.............","........0TTTTTTTTTT0............","........0TTTTTTTTTTT0...........","........0TTTTTTTTTTTT0..........","........0TTTTTTTLLLLLT0.........","........0TTTTLTTL0000000........","........0TTTLLTTT0..............","........0TTLL0LTT0..............","........0TLL0.LTTT0.............","........0LL0..0LTT0.............","........0L0...0LTTT0............","........00.....0LTT0............","...............0LTTT0...........","...............0LLTT0...........","................0LTT0...........",".................000............","................................","................................","................................","................................"]],"pip":[["kkkk","kllk","kttk","kkkk"],["kkkk","kyYk","kYyk","kkkk"],["kkkk","krRk","kRrk","kkkk"],["kkkk","kqqk","kqak","kkkk"]]};

export const TOOL_META: Record<
  string,
  {
    w: number;
    h: number;
    hotspot?: [number, number];
    fps?: number;
    loop?: string;
    frames: string[];
  }
> = {
  "scissors": {
    "w": 32,
    "h": 32,
    "hotspot": [
      23,
      5
    ],
    "fps": 12,
    "loop": "once",
    "frames": [
      "idle",
      "half",
      "snip",
      "reopen"
    ]
  },
  "hand": {
    "w": 32,
    "h": 32,
    "hotspot": [
      12,
      18
    ],
    "fps": 10,
    "loop": "once",
    "frames": [
      "idle",
      "pat",
      "press",
      "lift"
    ]
  },
  "toolbox": {
    "w": 6,
    "h": 8,
    "hotspot": [
      3,
      7
    ],
    "fps": 8,
    "loop": "once",
    "frames": [
      "closed",
      "lifting",
      "open"
    ]
  },
  "clip": {
    "w": 8,
    "h": 8,
    "fps": 8,
    "frames": [
      "a",
      "b",
      "c",
      "d"
    ]
  },
  "patch": {
    "w": 16,
    "h": 16,
    "fps": 6,
    "frames": [
      "leave",
      "air"
    ]
  },
  "arrow": {
    "w": 12,
    "h": 13,
    "hotspot": [
      0,
      0
    ],
    "frames": [
      "idle"
    ]
  },
  "off": {
    "w": 32,
    "h": 32,
    "hotspot": [
      8,
      3
    ],
    "frames": [
      "idle"
    ]
  },
  "pip": {
    "w": 4,
    "h": 4,
    "frames": [
      "green",
      "sun",
      "poppy",
      "grey"
    ]
  },
  "dirt": {
    "w": 3,
    "h": 3,
    "frames": [
      "0",
      "1",
      "2"
    ]
  }
};

export const UI_PALETTE: Record<string, string> = {
  "k": "#1d2a1c",
  "d": "#145028",
  "e": "#2f7a38",
  "g": "#3a9848",
  "t": "#6ec848",
  "l": "#8ae05e",
  "w": "#fff9e0",
  "c": "#fff4b0",
  "y": "#ffd24a",
  "Y": "#e0a020",
  "r": "#e05040",
  "R": "#a02c28",
  "b": "#7eb4f0",
  "B": "#3a78a0",
  "p": "#e878c0",
  "v": "#c070f0",
  "s": "#8a5a32",
  "S": "#5a3a20",
  "m": "#dfe5e8",
  "M": "#7a848c",
  "o": "#f0902a",
  "h": "#f2c08a",
  "H": "#c8905a",
  "n": "#b09870",
  "N": "#7a6a48",
  "z": "#4b5a46",
  "G": "#2f7a38"
};

export const UI_SPRITES: Record<string, string[]> = {"cloud":["...........wwwwww.............",".....wwww.wwwwwwwwwwww.........","...wwwwwwwwwwwwwwwwwwwwwww.....",".wwwwwwwwwwwwwwwwwwwwwwwwwwww..","wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"],"sun":["....yyyy....","..yyyyyyyy..",".yyyyyyyyyy.",".yyyyyyyyyy.","yyyyyyyyyyyy","yyyyyyyyyyyy","yyyyyyyyyyyy","yyyyyyyyyyyy",".yyyyyyyyyy.",".yyyyyyyyyy.","..yyyyyyyy..","....yyyy...."],"mow":["................","..k.............","...k............","....k...........",".....k..........","......k.........",".......kkkkkkk..","......kRRRRRRRk.","......kRrrrrrRk.",".....kkkkkkkkkkk","....kMMkddddkMMk","...kMmmMkddkMmmM","...kMmmMkkkkMmmM","....kMMk....kMMk",".....kk......kk.","................"],"pull":["................",".....kkkkk......","....khhhhhk.....","...khhhhhhhk....","...khHhhHhhk.k..","...khhhhhhhkhk..","....kkhhhhkkk...",".....khHHhk.....","....kttlkttk....","...ktgtktgtk....","...kgtgktgtk.k..","..kgegtkgeg.kk..","..kedgdkdge.....","...kkdddddk.....","................","................"],"handOpen":[".......kk.......","....kk.khk.kk...","...khkkkhkkhk...","...khhkhhkhhk.k.","...khhkhhkhhkhk.",".kk.khhhhhhhkhk.","khhkkhhhhhhhhhk.","khhhkhhhhhhhhk..",".khhhhhhhhhhhk..","..khhhhhhhhhk...","...khhhhhhhhk...","....khhhhhhk....","....kkkkkkkk...."],"tuft":["................",".......l........","..l....t...l....","..t...lt...t....","..t...tg..lt..r.","..tg..tg..tg.rwr","..tg..tg..tg..r.",".ltge.tge.tge.e.",".tgeeltgeltgeet.",".tgdetgdetgdeet.",".gdddgdddgdddeg.","kkkkkkkkkkkkkkkk","................","................","................","................"],"clock":["................","....kkkkkkk.....","...kwwwwwwwk....","..kwwwkkwwwwk...","..kwwwkwwwwwk...","..kwwwkwwwwwk...","..kwwwkkkkwwk...","..kwwwwwwwwwk...","..kwwwwwwwwwk...","...kwwwwwwwk....","....kkkkkkk.....","................"],"gear":["................",".....kk.kk......","....kmmkmmk.....","...kmmmmmmmk....","..kkmmkkkmmkk...","..kmmkwwwkmmk...","...kmkwwwkmk....","..kmmkwwwkmmk...","..kkmmkkkmmkk...","...kmmmmmmmk....","....kmmkmmk.....",".....kk.kk......","................"],"chart":["................","..............k.",".............kyk","....k........kyk","...kgk...k...kyk","...kgk..kgk..kyk","...kgk..kgk..kyk",".k.kgk..kgk..kyk","kgkkgk..kgk..kyk","kgkkgk..kgk..kyk","kkkkkkkkkkkkkkkk","................"],"shield":["....kkkkkkkk....","...kggggggggk...","...kgggkkgggk...","...kggkwwkggk...","...kggkwwkggk...","....kggwwggk....","....kgggggggk...",".....kgggggk....","......kgggk.....",".......kgk......","........k......."],"dl":["................","......kkkk......","......kddk......","......kddk......","......kddk......","....kkkddkkk....",".....kdddddk....","......kdddk.....",".......kdk......","..kkkkkkkkkkkk..","..kddddddddddk..","..kkkkkkkkkkkk.."],"x":["k....k",".k..k.","..kk..","..kk..",".k..k.","k....k"],"check":[".........k","........kk","k......kk.","kk....kk..",".kk..kk...","..kkkk....","...kk....."],"globeR":["....kkkkkk....","..kkrrrrrrkk..",".krrrkkkkyyyk.","krrrkbbbbkyyyk","krrkbbwwbbkyyk","krrkbbwwbbkyyk","kgrkbbbbbbkyyk","kggkkbbbbkkyyk",".kgggkkkkyyyk.","..kkgggggykk..","....kkkkkk...."],"globeB":["....kkkkkk....","..kkBBBBBBkk..",".kBBBbbbbBBBk.","kBBbbbbbbbbBBk","kBbbbwwbbbbgBk","kBbbbbbbbbggBk","kBBbbbbbbgggBk","kBBBbbbbgggBBk",".kBBBBBBBBBBk.","..kkBBBBBBkk..","....kkkkkk...."],"globeO":["....kkkkkk....","..kkooooookk..",".koooooyyoook.","koooyyyoooooRk","kooyyoooRoooRk","kooyoooRRRooRk","kooooRRRRRoRRk","kooooRRRRRRRRk",".koooRRRRRRRk.","..kkoRRRRRkk..","....kkkkkk...."],"moon":["...kkk..","..kyyk..",".kyykk..",".kyyk...",".kyyk...",".kyyyk.k","..kyyyyk","...kkkk."],"heart":[".kk.kk.","krrkrrk","krwrrrk","krrrrrk",".krrrk.","..krk..","...k..."],"leaf":["........","...llt..","..lttte.",".ltttee.",".tteee..","teee....","e.......","........"]};
