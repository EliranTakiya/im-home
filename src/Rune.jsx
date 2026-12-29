import {runes} from './runes.js'

export default function Rune({type,fallback}){
  return runes[type]?<svg viewBox="-16 -16 32 32" width="1.2em" height="1.2em" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={runes[type]}/>
  </svg>:fallback
}
