export function readDisplay(){
  try{return JSON.parse(localStorage.getItem('home-display-v1'))??{}}catch{return {}}
}
export function applyDisplay(prefs){
  document.documentElement.dataset.calm=prefs.calm?'yes':'no'
  document.documentElement.dataset.contrast=prefs.contrast?'high':'normal'
  document.documentElement.dataset.detail=prefs.eco?'low':'auto'
}
