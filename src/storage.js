const STORAGE_KEY='patri-plays-v1';
export function readState(){
  try {const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'); if(value?.version===1)return value;} catch{}
  return {version:1,maze:null,mazeCompleted:0,battles:{},players:['Patri','Tu']};
}
export function writeState(state){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}catch{return false;}
}
