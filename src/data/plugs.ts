// Plug families by country, from worldstandards.eu (read Dec 24, 2026). C, E and F plugs work together, and so do most A and B ones.
const RAW = `US:A,AF:C,AL:C,DZ:C,AS:A,AD:C,AO:C,AI:A,AG:A,AR:I,AM:C,AW:A,AU:I,AT:C,AZ:C,BS:A,BH:G,BD:ACDMG,BB:A,BY:C,BE:C,BZ:A,BJ:C,BT:CDM,BO:AC,BA:C,BW:M,BR:CN,VG:A,BN:G,BG:C,BF:C,MM:ACDGI,BI:C,KH:ACG,CM:C,CA:A,CV:C,CF:C,TD:C,CL:CL,CN:AI,CO:A,KM:C,CG:C,CD:C,CK:I,CR:A,CI:C,HR:C,CU:A,CW:A,CY:G,CZ:C,DK:CK,DJ:C,DM:G,DO:A,TL:CI,EC:A,EG:C,SV:A,GQ:C,ER:CL,EE:C,SZ:CMN,ET:CG,FJ:I,FI:C,FR:C,GA:C,GM:G,GE:C,DE:C,GH:G,GR:C,GD:G,GT:A,GW:C,GN:C,GY:A,HT:A,NL:C,HN:A,HK:G,HU:C,IS:C,IN:DM,ID:C,IR:C,IQ:CG,IE:G,IL:CH,IT:CL,JM:A,JP:A,JO:CG,KZ:C,KE:G,KI:I,KP:C,KR:C,XK:C,KW:G,KG:C,LA:AC,LV:C,LB:C,LS:M,LR:CDG,LY:CL,LI:CJ,LT:C,LU:C,MK:C,MG:C,MW:G,MY:G,MV:CDG,ML:C,MT:G,MH:A,MR:C,MU:CG,MX:A,FM:A,MD:C,MC:C,MN:C,ME:C,MS:AG,MA:C,MZ:CMN,MO:G,MQ:C,YT:C,NA:CMN,NR:I,NP:CDM,NC:C,NZ:I,NI:A,NE:C,NG:G,NU:I,NF:I,NO:C,OM:G,PK:CD,PW:A,PS:CH,PA:A,PG:I,PY:ACN,PE:AC,PH:AC,PN:I,PL:C,PT:C,PR:A,QA:G,RE:C,RO:C,RU:C,RW:CG,KN:AG,LC:AG,PM:C,VC:AG,WS:I,SM:C,ST:C,SA:G,SN:CD,RS:C,SC:G,SL:DG,SG:G,SK:C,SI:C,SB:I,SO:CG,ZA:CMN,ES:C,LK:DGM,SD:CDG,SR:C,SE:C,CH:CJ,SY:CL,TW:A,TJ:CI,TZ:DG,TH:AC,TG:C,TO:I,TT:A,TN:C,TR:C,TM:C,TV:I,UG:G,UA:C,AE:G,GB:G,VI:A,UY:CIL,UZ:C,VU:I,VE:A,VN:AC,YE:ADG,ZM:CDG,ZW:DG`;
// Saint Kitts to Zimbabwe come from Wikipedia's Mains electricity by country (read Dec 24, 2026).
export const PLUGS: Record<string, string> = Object.fromEntries(RAW.split(',').map(x => x.split(':') as [string, string]));
/** true: bring an adapter. false: your plugs work. undefined: we don't know. */
export function needsAdapter(home: string | undefined, to: string | undefined): boolean | undefined {
  if (!home || !to) return undefined;
  if (home === to) return false;
  const a = PLUGS[home], b = PLUGS[to];
  return a && b ? ![...a].some(x => b.includes(x)) : undefined;
}
