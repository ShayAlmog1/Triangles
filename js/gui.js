let edgeOffset = 12
let menuSize = {x: 40, y: 400} 
let menuPos = {x: width - menuSize.x - edgeOffset, y: height/2 - menuSize.y/2}

function container(){
    fill(245)
    rect(menuPos.x, menuPos.y , menuSize.x, menuSize.y, menuSize.x/2)
}

function drawSideMenu(){
    if(mouseX > menuPos.x && mouseX < menuPos.x + menuSize.x && mouseY > menuPos.y && mouseY < menuPos.y + menuSize.y){
        container()
        //        
    }
}

function button(x, y, w, h, symbol, callback){
    fill(255)
    rect(x, y, w, h, 5)
    fill(0)
    textAlign(CENTER, CENTER)
    textSize(16)
    text(symbol, x + w/2, y + h/2)

    if(mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h && mouseIsPressed){
        callback()
    }
}