const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 遊戲狀態
let score = 0;
let gameOver = false;
let speed = 5;
let timer = 0;
let obstacleTimer = 0;
let dino, obstacles;
let bgX = 0;

// 圖片
const dinoImg = new Image(); dinoImg.src = 'dino.png';
const cactusImg = new Image(); cactusImg.src = 'cactus.png';
const bgImg = new Image(); bgImg.src = 'background.png';

// ===== Firebase 初始化 =====
const firebaseConfig = {
  apiKey: "你的APIKEY",
  authDomain: "你的專案.firebaseapp.com",
  databaseURL: "https://你的專案-default-rtdb.firebaseio.com",
  projectId: "你的專案ID",
  storageBucket: "你的專案.appspot.com",
  messagingSenderId: "你的senderID",
  appId: "你的appID"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// 排行榜
let highScores = [];
db.ref('scores').orderByChild('score').limitToLast(5).on('value', snapshot=>{
    highScores = [];
    snapshot.forEach(child=>{
        highScores.push(child.val());
    });
    highScores.sort((a,b)=>b.score - a.score);
});

// 初始化遊戲
function init(){
    dino = {
        x: 50, y: 150, width: 40, height: 40, vy: 0,
        jump(){ if(this.y>=150) this.vy=-12; },
        update(){ this.vy+=0.6; this.y+=this.vy; if(this.y>150){this.y=150; this.vy=0;} },
        draw(){ ctx.drawImage(dinoImg,this.x,this.y,this.width,this.height); }
    };
    obstacles = [];
    timer = 0;
    obstacleTimer = 0;
    score = 0;
    speed = 5;
    gameOver = false;
    bgX = 0;
}

// 生成障礙物（放大版）
function spawnObstacle(){
    const obstacleWidth = 40;
    const obstacleHeight = 40 + Math.random()*20;
    obstacles.push({
        x: canvas.width,
        y: canvas.height - obstacleHeight,
        width: obstacleWidth,
        height: obstacleHeight
    });
}

// 上傳分數
async function submitScore(){
    const name = prompt("輸入你的名字");
    if(name){
        const newRef = db.ref('scores').push();
        await newRef.set({name, score});
    }
}

// 遊戲循環
function loop(){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // 背景滾動
    bgX -= speed; if(bgX<=-canvas.width) bgX=0;
    ctx.drawImage(bgImg,bgX,0,canvas.width,canvas.height);
    ctx.drawImage(bgImg,bgX+canvas.width,0,canvas.width,canvas.height);

    if(!gameOver){
        dino.update();
        timer++;
        obstacleTimer++;

        // 固定間隔生成障礙物
        if(obstacleTimer > 120){
            spawnObstacle();
            obstacleTimer = 0;
        }

        if(timer%300===0) speed+=0.5;

        obstacles.forEach((o,i)=>{
            o.x -= speed;
            ctx.drawImage(cactusImg,o.x,o.y,o.width,o.height);

            // 碰撞檢測
            if(dino.x<o.x+o.width && dino.x+dino.width>o.x &&
               dino.y<o.y+o.height && dino.y+dino.height>o.y){
                   gameOver = true;
                   submitScore();
               }

            if(o.x+o.width<0){ obstacles.splice(i,1); score++; }
        });
    }

    dino.draw();

    // 分數
    ctx.fillStyle='#000';
    ctx.font='16px Arial';
    ctx.fillText('分數: '+score, canvas.width-100, 20);

    // 排行榜（黑色文字）
    ctx.fillStyle = '#000';
    ctx.font = '14px Arial';
    ctx.fillText('排行榜:', canvas.width-150, 40);
    highScores.forEach((s,i)=>{
        ctx.fillStyle = '#000';
        ctx.fillText(`${i+1}. ${s.name}: ${s.score}`, canvas.width-150, 60+i*20);
    });

    // 遊戲結束提示
    if(gameOver){
        ctx.fillStyle='red';
        ctx.font='24px Arial';
        ctx.fillText('遊戲結束',220,100);
        ctx.font='14px Arial';
        ctx.fillText('按空白鍵重新開始',180,130);
    }

    requestAnimationFrame(loop);
}

// 空白鍵跳躍 / 重玩
document.addEventListener('keydown', e=>{
    if(e.code==='Space'||e.key===' '){
        if(gameOver) init(); else dino.jump();
    }
});

// 啟動
init();
loop();
