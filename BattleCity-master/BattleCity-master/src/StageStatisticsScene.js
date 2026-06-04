function StageStatisticsScene(sceneManager, stage, players, gameOver) {
  var self = this;

  this._sceneManager = sceneManager;
  this._stage = stage;
  if (players instanceof Player) { players = [players]; }
  this._players = players;
  this._gameOver = gameOver;

  this._script = new Script();

  var player1 = this._players[0];
  var player2 = this._players.length > 1 ? this._players[1] : null;

  this._basicTankPoints = new StageStatisticsPoints(100, player1.getTanks(Tank.Type.BASIC), this._script);
  this._fastTankPoints = new StageStatisticsPoints(200, player1.getTanks(Tank.Type.FAST), this._script);
  this._powerTankPoints = new StageStatisticsPoints(300, player1.getTanks(Tank.Type.POWER), this._script);
  this._armorTankPoints = new StageStatisticsPoints(400, player1.getTanks(Tank.Type.ARMOR), this._script);

  if (player2) {
    this._basicTankPoints2 = new StageStatisticsPoints(100, player2.getTanks(Tank.Type.BASIC), this._script);
    this._fastTankPoints2 = new StageStatisticsPoints(200, player2.getTanks(Tank.Type.FAST), this._script);
    this._powerTankPoints2 = new StageStatisticsPoints(300, player2.getTanks(Tank.Type.POWER), this._script);
    this._armorTankPoints2 = new StageStatisticsPoints(400, player2.getTanks(Tank.Type.ARMOR), this._script);
  } else {
    this._basicTankPoints2 = null;
    this._fastTankPoints2 = null;
    this._powerTankPoints2 = null;
    this._armorTankPoints2 = null;
  }

  this._drawTotal = false;

  this._script.enqueue(new Delay(this._script, 30));
  this._script.enqueue({execute: function () { self._basicTankPoints.show(); }});
  this._script.enqueue(this._basicTankPoints);
  this._script.enqueue({execute: function () { self._fastTankPoints.show(); }});
  this._script.enqueue(this._fastTankPoints);
  this._script.enqueue({execute: function () { self._powerTankPoints.show(); }});
  this._script.enqueue(this._powerTankPoints);
  this._script.enqueue({execute: function () { self._armorTankPoints.show(); }});
  this._script.enqueue(this._armorTankPoints);
  if (player2) {
    this._script.enqueue({execute: function () { self._basicTankPoints2.show(); }});
    this._script.enqueue(this._basicTankPoints2);
    this._script.enqueue({execute: function () { self._fastTankPoints2.show(); }});
    this._script.enqueue(this._fastTankPoints2);
    this._script.enqueue({execute: function () { self._powerTankPoints2.show(); }});
    this._script.enqueue(this._powerTankPoints2);
    this._script.enqueue({execute: function () { self._armorTankPoints2.show(); }});
    this._script.enqueue(this._armorTankPoints2);
  }
  this._script.enqueue({execute: function () { self._drawTotal = true; }});
  this._script.enqueue(new Delay(this._script, 60));
  this._script.enqueue({execute: function () {
    for (var i = 0; i < self._players.length; i++) {
      self._players[i].resetTanks();
    }
    if (gameOver) {
      sceneManager.toGameOverScene();
    }
    else {
      sceneManager.toGameScene(stage + 1, self._players);
    }
  }});
};

StageStatisticsScene.prototype.update = function () {
  this._script.update();
};

StageStatisticsScene.prototype.draw = function (ctx) {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.fillStyle = "#feac4e";
  ctx.fillText("20000", 306, 46);

  ctx.fillStyle = "#ffffff";
  ctx.fillText("STAGE " + ("" + this._stage).lpad(" ", 2), 194, 78);

  var player1 = this._players[0];
  var player2 = this._players.length > 1 ? this._players[1] : null;

  // 1P column (left)
  ctx.drawImage(ImageManager.getImage('roman_one_red'), 52, 96);
  ctx.fillStyle = "#e44437";
  ctx.fillText("-PLAYER", 66, 110);
  ctx.fillStyle = "#feac4e";
  ctx.fillText(("" + player1.getScore()).lpad(" ", 7), 66, 142);

  ctx.fillStyle = "#ffffff";
  ctx.fillText("PTS", 130, 190);
  this._basicTankPoints.draw(ctx, 34, 190);
  ctx.drawImage(ImageManager.getImage('tank_basic_up_c0_t1'), 241, 169);
  ctx.drawImage(ImageManager.getImage('arrow'), 226, 176);

  ctx.fillText("PTS", 130, 238);
  this._fastTankPoints.draw(ctx, 34, 238);
  ctx.drawImage(ImageManager.getImage('tank_fast_up_c0_t1'), 241, 217);
  ctx.drawImage(ImageManager.getImage('arrow'), 226, 224);

  ctx.fillText("PTS", 130, 286);
  this._powerTankPoints.draw(ctx, 34, 286);
  ctx.drawImage(ImageManager.getImage('tank_power_up_c0_t1'), 241, 265);
  ctx.drawImage(ImageManager.getImage('arrow'), 226, 272);

  ctx.fillText("PTS", 130, 334);
  this._armorTankPoints.draw(ctx, 34, 334);
  ctx.drawImage(ImageManager.getImage('tank_armor_up_c0_t1'), 241, 313);
  ctx.drawImage(ImageManager.getImage('arrow'), 226, 320);

  ctx.fillText("TOTAL", 100, 366);
  ctx.drawImage(ImageManager.getImage('white_line'), 192, 346);
  if (this._drawTotal) {
    ctx.fillText(("" + player1.getTanksCount()).lpad(" ", 2), 194, 366);
  }

  // 2P column (right) — only in multiplayer
  if (player2 && this._basicTankPoints2) {
    var xOff = 240;
    ctx.drawImage(ImageManager.getImage('roman_two_red'), 52 + xOff, 96);
    ctx.fillStyle = "#e44437";
    ctx.fillText("-PLAYER", 66 + xOff, 110);
    ctx.fillStyle = "#feac4e";
    ctx.fillText(("" + player2.getScore()).lpad(" ", 7), 66 + xOff, 142);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("PTS", 130 + xOff, 190);
    this._basicTankPoints2.draw(ctx, 34 + xOff, 190);
    ctx.drawImage(ImageManager.getImage('tank_basic_up_c0_t1'), 241 + xOff, 169);
    ctx.drawImage(ImageManager.getImage('arrow'), 226 + xOff, 176);

    ctx.fillText("PTS", 130 + xOff, 238);
    this._fastTankPoints2.draw(ctx, 34 + xOff, 238);
    ctx.drawImage(ImageManager.getImage('tank_fast_up_c0_t1'), 241 + xOff, 217);
    ctx.drawImage(ImageManager.getImage('arrow'), 226 + xOff, 224);

    ctx.fillText("PTS", 130 + xOff, 286);
    this._powerTankPoints2.draw(ctx, 34 + xOff, 286);
    ctx.drawImage(ImageManager.getImage('tank_power_up_c0_t1'), 241 + xOff, 265);
    ctx.drawImage(ImageManager.getImage('arrow'), 226 + xOff, 272);

    ctx.fillText("PTS", 130 + xOff, 334);
    this._armorTankPoints2.draw(ctx, 34 + xOff, 334);
    ctx.drawImage(ImageManager.getImage('tank_armor_up_c0_t1'), 241 + xOff, 313);
    ctx.drawImage(ImageManager.getImage('arrow'), 226 + xOff, 320);

    ctx.fillText("TOTAL", 100 + xOff, 366);
    ctx.drawImage(ImageManager.getImage('white_line'), 192 + xOff, 346);
    if (this._drawTotal) {
      ctx.fillText(("" + player2.getTanksCount()).lpad(" ", 2), 194 + xOff, 366);
    }
  }
};
