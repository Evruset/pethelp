/** Presentation groups only: preserve every returned clinic-local slot and version. */
export const availabilityPeriods=[
 {id:'night',label:'Ночь',range:'00:00–05:59'},
 {id:'morning',label:'Утро',range:'06:00–11:59'},
 {id:'day',label:'День',range:'12:00–17:59'},
 {id:'evening',label:'Вечер',range:'18:00–23:59'},
] as const;
export function periodForTime(localTime:string){const hour=Number(localTime.slice(0,2));return availabilityPeriods[hour<6?0:hour<12?1:hour<18?2:3].id;}
