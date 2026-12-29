// Two mono reels, indexed by running direction and street or by action.
// Offsets and lengths are seconds. The last column on March's reel is the
// recorded amplitude at 24 Hz, normalized for animation under the moustache.
export const revisions = {"board": "2e0f20af0c02", "march": "b0cab960b04d"} as const
export type Reel = keyof typeof revisions
export const voices = {
  d92: [0.18, 3.932, "Next stop, East Ninety-second Street. Jewish Museum.", ""],
  d89: [4.342, 3.912, "Next stop, East Eighty-ninth Street. The Guggenheim.", ""],
  d86: [8.484, 4.012, "Next stop, East Eighty-sixth Street. Neue Galerie.", ""],
  d82: [12.726, 4.932, "Next stop, East Eighty-second Street. The Metropolitan Museum of Art.", ""],
  d80: [17.888, 3.592, "Next stop, East Eightieth Street. South Steps.", ""],
  d76: [21.71, 3.922, "Next stop, East Seventy-sixth Street. The Park Wall.", ""],
  d73: [25.862, 4.052, "Next stop, East Seventy-third Street. Boat Pond Walk.", ""],
  d70: [30.144, 4.122, "Next stop, East Seventieth Street. The Frick Collection.", ""],
  d67: [34.496, 2.882, "Next stop, East Sixty-seventh Street.", ""],
  d64: [37.608, 4.082, "Next stop, East Sixty-fourth Street. Central Park Zoo.", ""],
  d60: [41.92, 3.962, "Next stop, East Sixtieth Street. Grand Army Plaza.", ""],
  u61: [46.112, 3.952, "Next stop, Madison Avenue and East Sixty-first Street.", ""],
  u65: [50.294, 2.752, "Next stop, East Sixty-fifth Street.", ""],
  u69: [53.276, 3.762, "Next stop, East Sixty-ninth Street. Armory Walk.", ""],
  u72: [57.268, 2.902, "Next stop, East Seventy-second Street.", ""],
  u75: [60.4, 3.942, "Next stop, East Seventy-fifth Street. Breuer Building.", ""],
  u78: [64.572, 3.892, "Next stop, East Seventy-eighth Street. The Carlyle.", ""],
  u81: [68.694, 3.682, "Next stop, East Eighty-first Street. Museum Walk.", ""],
  u84: [72.606, 2.842, "Next stop, East Eighty-fourth Street.", ""],
  u88: [75.678, 2.892, "Next stop, East Eighty-eighth Street.", ""],
  u91: [78.8, 3.852, "Next stop, East Ninety-first Street. Carnegie Hill.", ""],
  u95: [82.882, 3.962, "Next stop, Madison Avenue and East Ninety-fifth Street.", ""],
  last95: [87.074, 4.432, "Last stop, Reservoir Walk. Please take all your belongings.", ""],
  last76: [91.736, 4.552, "Last stop, the Park Wall. Thank you for riding with us.", ""],
  hands: [0.18, 2.902, "Go on, Price. I've got the wheel.", "0002dfffffffda8139baaa611100000000000000008de843ddb2019589875432100000"],
  cover: [3.312, 2.712, "Leave it in drive. I know the way.", "0004affe7c9deba73deffea632200000000000004abbbdffa5c7cfed9642000000"],
  hold: [6.254, 2.662, "Take your time. I'll keep the air up.", "0000afb23e805dec96542000000000000007aa306e800ffffffeb97530000000"],
  walk: [9.146, 2.872, "I'll be right here when you get back.", "0005bef88ffb9ffff8341cfea74320000000000000069abdb46db303bba7310100000"],
  board: [12.248, 2.262, "There you are. Saved your seat.", "0005aefdccbabdeffa40000000000000014ffd65cb664dfc8000000"],
  terminal: [14.74, 3.222, "End of the line, Price. I'll wait here with you.", "0005cffcf846caaeefca9505788862010000000000000005adbffff322dfd9de91136644200000"],
  fog: [18.192, 4.682, "Used to wipe that window with a page of the morning paper.", "0007ca320df9efffa102efc742bfffb59998762000000000000000001740940118efffc8324631017779bceeccb9a96127a95003433300000"],
  winter: [23.104, 3.852, "Snow like this, you can hear the tires think.", "0001340aeeffcefda1007ddca411100000000000000007f81dfa56dfdb5a9022affffb97752430047664100000000"],
  road: [27.186, 3.522, "That light's been late since nineteen fifty-two.", "000affe68dfff807402dfeb99aeffb40004527863427cdee70021defed9118d7005a7021bbca875300000"],
  park: [30.938, 5.152, "My daughter used to race us on her bike. Right along that wall.", "0008bcc74dffffbdca79ca4406a65cfeb343a96337ab977887201adda74000000000000000000005bffffafc97cffedbb956adda30047abb998764200000"],
  past: [36.32, 4.572, "See that kid selling papers? I still owe him a dime.", "0000117ab7efd80019fb63544ffffdca3139ef507db973000000000000000003cd64424fffea206dffb8898885305acdc9865444200000"],
  future: [41.122, 2.662, "They finally finished that station.", "0007efa2111afffffecacdb71111dfed943310798404430799a7331444300000"],
  alpine: [44.014, 3.172, "That's a good seat for watching the lake.", "0008ff936fe6209fff5388875cfea51111088449dffa33558776649b87addb840000001000000"],
  ember: [47.416, 3.182, "I suppose that counts as out of town.", "0005cc543913dfffc647fff900236bccca6444874332200018ffc8a410248bba9754322100000"],
  tide: [50.828, 2.602, "Easy now. Let her drift around.", "0007efd9dfedca9630000000000000004df6ef938ff8304bcffec9653100000"],
  break: [53.66, 3.192, "Keep her steady. I've got the other end.", "000029ee33efb55438efc7864300000000000000afff63bfff701beeee6cbbcba987643200000"],
  whales: [57.082, 4.472, "She's all the way up from the last row. Give her room.", "0001226a859fffffff78dccfeeddeff7010110788876545beda862320269cddb864322000000000000001cd7dfc8acdb975432100000"],
  back: [61.784, 3.402, "There we are. Right where we left it.", "00037ceffffebabbccdcbb865310000000000000000245afffa3059ceeaadd58bfc731000466400000"],
} as const
export type Cue = keyof typeof voices
export type Call = Extract<Cue,`d${number}`|`u${number}`|`last${number}`>
export type MarchCue = Exclude<Cue,Call>
