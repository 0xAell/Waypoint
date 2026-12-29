import type {Kind} from './addresses'

// One layout for the builder, shelf actions and repair labels. The slots
// fix the floor plan independently of what a particular shop puts there.
export type Slot='case'|'display'|'stand'|'cart'|'bureau'
export const layout={
  books:{case:'bookcase',display:'book table',stand:'reading stand',cart:'sofa',bureau:'lamp table'},
  tailor:{case:'coat rack',display:'sewing table',stand:'fabric stand',cart:'fabric stand',bureau:'fabric stand'},
  florist:{case:'flower rack',display:'flower shelf',stand:'flower stand',cart:'flower stand',bureau:'flower stand'},
  market:{case:'produce rack',display:'fruit crates',stand:'fruit crates',cart:'fruit crates',bureau:'fruit crates'},
  workshop:{case:'tool rack',display:'workbench',stand:'wheel stand',cart:'workbench',bureau:'workbench'},
  music:{case:'record rack',display:'record bins',stand:'turntable',cart:'record bins',bureau:'turntable'},
  post:{case:'sorting rack',display:'parcel table',stand:'parcel table',cart:'parcel table',bureau:'parcel table'},
  bakery:{case:'bread rack',display:'pastry case',stand:'cake stand',cart:'bread cart',bureau:'espresso bar'},
  apartment:{case:'mail rack',display:'bench',stand:'lamp table',cart:'sofa',bureau:'lamp table'},
  hotel:{case:'luggage rack',display:'sofa',stand:'baggage cart',cart:'lamp table',bureau:'lamp table'},
  gallery:{case:'exhibit',display:'plinth',stand:'plinth',cart:'pedestal',bureau:'plinth'},
  cafe:{case:'cup rack',display:'pastry case',stand:'espresso bar',cart:'lamp table',bureau:'espresso bar'},
} as const satisfies Record<Kind,Record<Slot,string>>
export type Arrangement=(typeof layout)[Kind][Slot]
