function LivesView(player, y, romanImage) {
  this._player = player;
  this._y = y || 256;
  this._romanImage = romanImage || 'roman_one';
}

LivesView.prototype.draw = function (ctx) {
  ctx.fillStyle = "#000000";
  ctx.font = "16px prstart"

  ctx.drawImage(ImageManager.getImage(this._romanImage), 468, this._y - 36);

  ctx.fillText("P", 482, this._y - 16);
  ctx.fillText(this._player.getLives(), 482, this._y);

  ctx.drawImage(ImageManager.getImage('lives'), 465, this._y - 20);
};
