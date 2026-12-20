// On-stage identities. The audio bank still uses the original recording IDs.
export const aliases={Rook:'Midge',Cipher:'Hector',Hiss:'Pixel',Vice:'Lulu',Sable:'Dizzy',Slate:'Moss',Wick:'Hector',
  Rasp:'Pip',Tripwire:'Echo',Grift:'Fig',Vex:'Dot',Shiv:'Lux',Switch:'Plum',Hex:'Dot',Splice:'Lux'}
export const recording=name=>Object.hasOwn(aliases,name)?aliases[name]:name
export const machines=['Rasp','Tripwire','Grift','Vex','Shiv','Switch','Hex','Splice']
export const players=['Rook','Cipher','Hiss','Vice','Sable','Slate','Wick']
