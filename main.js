let joints = [{x:200,y:550,start_x:200,start_y:550,vx:0,vy:0,mass:1,fixed:true,selected:true},{x:1000,y:550,start_x:1000,start_y:550,vx:0,vy:0,mass:1,fixed:true,selected:false}]
let beams = []
let mode = "build"
let floor1 = {x:0,y:550,w:300,h:50}
let floor2 = {x:900,y:550,w:300,h:50}
let wall1 = {x:0,y:0,w:50,h:550}
let wall2 = {x:1150,y:0,w:50,h:550}
let wall3 = {x:50,y:0,w:1100,h:50}
let water = {x:300,y:550,w:600,h:50}
var joint = 0
var beam_constant = 0.1
let car = {x: 150,y: 530,previousY: 530,vx: 0,vy: 0,w: 40,h: 20,mass: 10}
let running = false
var malleability = 4000
let crossed = "trying"
var money = 0
var mpm = 10
function setup() {
    createCanvas(1200, 600)
    document.oncontextmenu=()=>false
    document.getElementById("reset").disabled = true
    document.getElementById("start").disabled = true
}

function draw() {
    background(255)
    if (mode === "sim" && running) {
        for (let x = 0; x < joints.length; x++) {
            updateJoint(joints[x])
        }
        for (let step = 0; step < 10; step++) {
            for (let x = 0; x < beams.length; x++) {
                updateBeam(beams[x])
            }
        }
        for (let x = 0; x < beams.length; x++) {
            checkBending(beams[x])
        }
        for (let j of joints) {
            if (!j.fixed) {
                j.vx = j.x - j.previousX
                j.vy = j.y - j.previousY
            }
        }        
        updateCar()
        checkGroundCollision()
        checkBridgeCollision()
        checkWinLose()
    }
    for (let x = 0; x < beams.length; x++) {
        drawBeam(beams[x])
    }
    for (let x = 0; x < joints.length; x++) {
        drawJoint(joints[x])
    }
    fill(0)
    rect(floor1.x, floor1.y, floor1.w, floor1.h)
    rect(floor2.x, floor2.y, floor2.w, floor2.h)
    rect(wall1.x, wall1.y, wall1.w, wall1.h)
    rect(wall3.x, wall3.y, wall3.w, wall3.h)
    fill(0, 0, 255)
    rect(water.x, water.y, water.w, water.h)
    fill(255,0,0)
    rect(car.x,car.y,car.w,car.h)
    fill(0)
    rect(wall2.x, wall2.y, wall2.w, wall2.h)
    document.getElementById("info").innerHTML = "Mode: "+mode + " Money spent: "+money  
    textSize(40)
    textAlign(CENTER)
    if (crossed == "yes") {
        fill(0, 180, 0)
        text("YOU WIN!", width / 2, 200)
    }

    if (crossed == "no") {
        fill(255, 0, 0)
        text("YOU LOSE!", width / 2, 200)
    }    
}

function mousePressed() {
    if (mode !== "build" || mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
        return false
    }
    for (let x = 0; x < joints.length; x++) {
        if (dist(joints[x].x, joints[x].y, mouseX, mouseY) < 15) {
            if (mouseButton === RIGHT) {
                joints[joint].selected = false
                joint = x
                joints[joint].selected = true
                return false
            }
            let exists = false
            for (let b = 0; b < beams.length; b++) {
                if (
                    (beams[b].a === joint && beams[b].b === x) ||
                    (beams[b].a === x && beams[b].b === joint)
                ) {
                    exists = true
                    break
                }
            }
            if (!exists && joint !== x) {
                beams.push({a: joint,b: x,length: dist(joints[joint].x,joints[joint].y,joints[x].x,joints[x].y),collapsed: false})
                calculateMoney()
            }
            joints[joint].selected = false
            joint = x
            joints[joint].selected = true
            return false
        }
    }
    if (mouseButton === LEFT) {
        joints.push({x: mouseX,y: mouseY,start_x:mouseX,start_y:mouseY,vx: 0,vy: 0,mass: 1,fixed: false,selected: false})
        calculateMoney()
        let newJoint = joints.length - 1
        beams.push({a: joint,b: newJoint,length: dist(joints[joint].x,joints[joint].y,joints[newJoint].x,joints[newJoint].y),collapsed: false})
        calculateMoney()
        joints[joint].selected = false
        joint = newJoint
        joints[joint].selected = true
    }
    return false
}

function drawBeam(beam) {
    if (!beam.collapsed) {
        stroke(0)
        line(joints[beam.a].x,joints[beam.a].y,joints[beam.b].x,joints[beam.b].y)
    }
}
function drawJoint(joint) {
    if (joint.selected) {
        fill(255, 215, 0)
    } else {
        fill(0)
    }
    stroke(0)
    ellipse(joint.x, joint.y, 8, 8)
}
function updateBeam(beam) {
    if (beam.collapsed) {
        return
    }
    let a = joints[beam.a]
    let b = joints[beam.b]
    let cx = b.x - a.x
    let cy = b.y - a.y
    let dist = sqrt(cx ** 2 + cy ** 2)
    if (dist == 0) {
        return
    }
    let diff = (dist - beam.length) / dist
    if (!a.fixed && !b.fixed) {
        a.x += cx * diff * 0.5
        a.y += cy * diff * 0.5
        b.x -= cx * diff * 0.5
        b.y -= cy * diff * 0.5
    }
    else if (a.fixed && !b.fixed) {
        b.x -= cx * diff
        b.y -= cy * diff
    }
    else if (!a.fixed && b.fixed) {
        a.x += cx * diff
        a.y += cy * diff
    }
}

function updateJoint(joint) {
    if (!joint.fixed) {
        joint.previousX = joint.x
        joint.previousY = joint.y       
        joint.vy += 0.05
        joint.vx *= 0.99
        joint.vy *= 0.99
        joint.x += joint.vx
        joint.y += joint.vy
    }
}

function keyPressed() {
    if (key === ' ') {
        changeMode()
    }
    if (key.toLowerCase() === "r" && mode === "sim") {
        reset()
    }
    if (key.toLowerCase() === "c" && mode === "build") {
        clearBridge()
    }
    if (key.toLowerCase() === "e" && mode === "sim") {
        start()
    }
    if (keyCode === BACKSPACE && mode === "build") {
        deleteJoint()
        return false
    }
    return false
}
function changeMode(){
    if (mode === "build") {
        mode = "sim"
        document.getElementById("clear").disabled = true
        document.getElementById("reset").disabled = false
        document.getElementById("start").disabled = false
        
    } else {
        mode = "build"
        reset()
        document.getElementById("reset").disabled = true
        document.getElementById("start").disabled = true
        document.getElementById("clear").disabled = false
    }
    return false
}
function reset() {
    crossed = "trying"
    running = false
    car.x = 150
    car.y = 530
    car.previousY = 530
    car.vx = 0
    car.vy = 0
    for (let x=0;x<joints.length;x++) {
        joints[x].x = joints[x].start_x
        joints[x].y = joints[x].start_y
        joints[x].vx = 0
        joints[x].vy = 0
    }
    for (let x = 0;x<beams.length;x++) {
        beams[x].collapsed = false
    }
}
function clearBridge() {
    joints = [{x:200,y:550,start_x:200,start_y:550,vx:0,vy:0,mass:1,fixed:true,selected:true},{x:1000,y:550,start_x:1000,start_y:550,vx:0,vy:0,mass:1,fixed:true,selected:false}]
    beams = []
    joint = 0
}
function start() {
    if (mode == "sim" && crossed == "trying") {
        running = true
        car.vx = 2
    }
}
function updateCar() {
    car.previousY = car.y
    car.vy += 0.2
    car.x += car.vx
    car.y += car.vy
}
function checkGroundCollision() {
    let floors = [floor1, floor2]
    for (let x=0;x<floors.length;x++) {
        if (car.x + car.w > floors[x].x && car.x < floors[x].x + floors[x].w && car.previousY + car.h <= floors[x].y && car.y + car.h >= floors[x].y && car.vy >= 0) {
            car.y = floors[x].y - car.h
            car.vy = 0
        }
    }
}
function applyCarWeight(beam, t) {
    if (!joints[beam.a].fixed) {
        joints[beam.a].vy += car.mass * 0.05 * (1 - t) / joints[beam.a].mass
    }
    if (!joints[beam.b].fixed) {
        joints[beam.b].vy += car.mass * 0.05 * t / joints[beam.b].mass
    }
}
function checkBridgeCollision() {
    let car_x = car.x + car.w / 2
    let bottom = car.y + car.h
    for (let x = 0; x < beams.length; x++) {
        let a = joints[beams[x].a]
        let b = joints[beams[x].b]
        if (car_x < min(a.x, b.x) || car_x > max(a.x, b.x) || b.x - a.x == 0 || beams[x].collapsed) {
            continue
        }
        let t = (car_x - a.x) / (b.x - a.x)
        let beam_y = a.y + t * (b.y - a.y)
        if (bottom >= beam_y - 10 && bottom <= beam_y + 15 && car.vy >= 0) {
            car.y = beam_y - car.h
            car.vy = 0
            applyCarWeight(beams[x], t)
            break
        }
    }
}
function checkBending(beam) {
    if (beam.collapsed) {
        return
    }
    let a = joints[beam.a]
    let b = joints[beam.b]
    let length = beam.length
    let moment = 0.05 * length * length / 8
    let car_x = car.x + car.w / 2
    if (b.x == a.x) {
        return
    }
    let t = (car_x - a.x) / (b.x - a.x)
    let beam_y = a.y + t * (b.y - a.y)

    if (car_x >= min(a.x, b.x) && car_x <= max(a.x, b.x) && abs(car.y + car.h - beam_y) < 10) {
        moment += car.mass * length / 20
    }
    if (moment > malleability) {
        beam.collapsed = true
    }
}
function deleteJoint() {
    if (mode != "build" || joints[joint].fixed) {
        return
    }
    for (let x = beams.length - 1; x >= 0; x--) {
        if (beams[x].a == joint || beams[x].b == joint) {
            beams.splice(x, 1)
        }
        else {
            if (beams[x].a > joint) {
                beams[x].a--
            }
            if (beams[x].b > joint) {
                beams[x].b--
            }
        }
    }
    joints.splice(joint, 1)
    joints.forEach(j => j.selected = false)
    joint = 0
    joints[0].selected = true
}
function checkWinLose() {
    if (crossed !== "trying"){ 
        return
    }
    if (car.x >= floor2.x && abs(car.y + car.h - floor2.y) < 2 && car.vy === 0) {
        crossed = "yes"
        running = false
    }
    if (car.x + car.w > water.x && car.x < water.x + water.w && car.y + car.h > water.y + 20) {
        crossed = "no"
        running = false
    }
}
function calculateMoney(){
    money = -40*mpm
    for (let x=0;x<beams.length;x++){
        money += round(beams[x].length*mpm)
    }
    for (let x=0;x<joints.length;x++){
        money += 20*mpm
    }
}