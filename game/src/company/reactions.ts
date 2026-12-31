import type {Action} from './company'
import type {Hand,Handover,Identity,Look} from './casting'
import {laterByName} from './longRun'

type Response=[hand:Hand,reaction:string]

// These notes describe the physical performance. They are never ambient
// captions. On the next visit Silas is someone the rider recognizes.
const returnVisit:Record<string,[Hand,Look,string]>={
  Vera:['brow','tilt','Takes a second look over the rims and smiles'],
  Leon:['salute','smile','Gives the other man in uniform a shorter salute'],
  June:['wave','smile','Gives a shy hello with the pencil'],
  Kit:['grip','lap','Checks the level on the recorder'],
  Inez:['wave','peek','Waves from behind the bag of rolls'],
  Frank:['shrug','shoes','Accepts that this man can drive without feet'],
  Alma:['chin','neighbor','Weighs her neighbor’s verdict'],
  Sid:['watch','nod','Confirms that the change is on time'],
  Pat:['salute','nod','Adds a small nod to the salute this time'],
  Ruth:['grip','nod','Looks from the old print to the old uniform'],
  Leo:['raise','peek','Gets the phone up a little faster this time'],
  Danny:['fold','lap','Confirms the page number before getting back to the story'],
  Mira:['grip','sigh','Makes sure the lid is on tight'],
  Gia:['brow','aisle','Opens an eye to check who woke her'],
  Ted:['shrug','window','Lets the matter go and checks the traffic'],
  Moe:['grip','still','Puts the transfer in both hands'],
  Rae:['wave','neighbor','Waves on behalf of the next seat too'],
  Nico:['point','aisle','Wants to know which way Evelyn went'],
  Maris:['chest','nod','Shows appreciation for the new shift'],
  Imani:['fold','double','Looks up from a book twice as quickly'],
  Shan:['hush','sigh','Tries to hide a yawn'],
  Rafi:['lift','nod','Gets the transfer ready for inspection'],
  Nora:['raise','nod','Offers the relief driver a shorter toast'],
  Em:['chin','ceiling','Checks the top of the cap again'],
  Dara:['raise','window','Frames the passing view in the phone'],
  Rose:['wave','double','Checks that someone else has recognized him too'],
  Ari:['lift','aisle','Raises the print for Evelyn to see'],
  Asha:['chest','blink','Enjoys being in on the joke'],
  Jack:['watch','neighbor','Checks the hour with the rider on the next cushion'],
  Nell:['wave','lap','Thinks better of a proper greeting halfway through'],
  Lou:['fold','sigh','Tucks back into a doze'],
  Max:['fold','window','Closes the book a little to look through the window'],
  Ty:['grip','double','Gives the phone as much attention as the wheel'],
  Naomi:['chest','smile','Returns the new driver’s smile'],
  Cal:['shrug','ceiling','Scans the ceiling once more for clues'],
  Bess:['grip','aisle','Gives the passing driver a closer look at the picture'],
  Manny:['raise','neighbor','Holds up a transfer and waits for a second opinion'],
  Zoe:['raise','smile','Enjoys the thought over a coffee'],
  Wes:['chin','shoes','Still puzzled by the empty footwell'],
  Linn:['grip','neighbor','Keeps a finger on the line and watches'],
  Clara:['grip','tilt','Keeps the screen in both hands this time'],
  Vik:['shrug','sigh','Registers the familiar presence with a sleepy shrug'],
}
export function secondVisit(name:string):Handover{
  const [hand,then,reaction]=returnVisit[name]??laterByName.get(name)![3]
  return {hand,then,reaction}
}
function choice(p:Identity,options:Hand[]):Hand{
  return options[(p.look>>>5)%options.length]
}
function protect(p:Identity):Hand{
  switch(p.activity){
    case 'diagram':case 'seeds':case 'transfer':case 'sketch':return 'lift'
    case 'phone':case 'cup':return 'raise'
    case 'photo':return 'chest'
    case 'recorder':case 'rolls':case 'reader':return 'grip'
    case 'swatch':return 'point'
    default:return choice(p,['hush','point','brace','stop','fold'])
  }
}
function wonder(p:Identity):Hand{
  switch(p.activity){
    case 'nap':return 'brow'
    case 'recorder':return 'point'
    case 'sketch':case 'photo':return 'grip'
    case 'phone':return 'raise'
    case 'reader':return 'fold'
    case 'rolls':return 'chest'
    case 'cup':return 'grip'
    default:return choice(p,['point','chin','brow','hush','chest'])
  }
}

// One small courtesy. A hand may already be busy keeping a place in a
// book or steadying a drink. The eye movement carries the rest of it.
function hello(p:Identity):Response{
  if(p.voice==='leon')return ['salute','Gives Evelyn a fellow porter’s salute']
  if(p.voice==='vera')return ['brow','Peers over the rims of her glasses']
  if(p.voice==='frank')return ['chin','Pauses with a hand at his chin']
  if(p.voice==='june')return ['wave','Waves with the tip of her pencil']
  if(p.voice==='inez')return ['grip','Offers Evelyn the bag of rolls']
  if(p.voice==='kit')return ['point','Tilts his microphone toward Evelyn']
  switch(p.activity){
    case 'nap':return ['brow','Rouses just long enough for a nod']
    case 'cup':return ['raise','Raises a small toast in passing']
    case 'reader':return ['fold','Marks the page and looks up']
    case 'photo':return ['chest','Holds a photograph close and smiles']
    case 'phone':return ['grip','Pauses with both hands on the phone']
    case 'transfer':return ['lift','Lifts a transfer by way of hello']
    case 'sketch':return ['wave','Gives a small wave with a pencil']
    case 'watch':return ['chest','Puts a hand to the heart and nods']
    default:return [choice(p,['wave','chin','chest','wave']),'Returns Evelyn’s greeting']
  }
}

export function action(p:Identity,event:Action):Response{
  const hand=p.handover.hand
  switch(event){
    case 'handover':return [hand,p.handover.reaction]
    case 'again':return [p.again.hand,p.again.reaction]
    case 'outside':return [choice(p,['wave','chin','grip','point','fold']),'Watches Evelyn step down to the curb']
    case 'reboard':return [choice(p,['wave','lift','grip','fold']),'Makes room in the aisle']
    case 'return':return [p.voice==='leon'?'salute':choice(p,['wave','grip','chest','fold','raise']),'Welcomes Evelyn back to the wheel']
    case 'greet':return hello(p)
    case 'asked':return ['raise','Catches the driver’s eye to ask for a reminder']
    case 'thanks':return [p.voice==='june'?'grip':p.activity==='cup'?'raise':'wave','Thanks Evelyn for the reminder']
    case 'miss':return [p.tempo>.88?'raise':'point','Looks back at the missed stop']
    case 'rough':return [p.voice==='vera'?'brow':p.activity==='cup'||p.voice==='inez'?'grip':'brace','Braces against a sudden stop']
    case 'whales':return [wonder(p),'Follows the whale overhead']
    case 'break':return [choice(p,['stop','hush','brace','chest','grip']),'Recoils from a loose panel']
    case 'repair':return [p.voice==='leon'?'salute':choice(p,['point','chin','hush','grip','wave']),'Studies the conductor’s repairs']
    case 'flood':return [protect(p),'Pulls both feet away from the rising water']
    case 'boat':return [p.voice==='inez'?'hush':choice(p,['chest','fold','grip','brace','hush']),'Finds a balance as the bus starts to roll']
    case 'land':return [choice(p,['grip','shrug','chest','fold','brace']),'Tests the floor underfoot']
    case 'past':return [wonder(p),'Searches the old street for a familiar building']
    case 'future':return [wonder(p),'Looks up at the new skyline']
    case 'snow':return [choice(p,['chest','fold','hush','grip','point','brow']),'Looks out across the snow']
    case 'space':return [wonder(p),'Studies the sky outside the coach']
    default:return [hand,'Settles into the seat']
  }
}
