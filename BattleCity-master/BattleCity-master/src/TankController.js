function TankController(eventManager, tank, keys) {
  SpriteController.call(this, eventManager, tank, keys);
  this._shootKey = (keys && keys.shoot) || Keyboard.Key.SPACE;
  this._eventManager.addSubscriber(this, [BaseExplosion.Event.DESTROYED]);
  this._active = true;
}

TankController.subclass(SpriteController);

TankController.prototype.notify = function (event) {
  SpriteController.prototype.notify.call(this, event);
  
  if (event.name == BaseExplosion.Event.DESTROYED) {
    this._sprite.stop();
    this._active = false;
  }
};

TankController.prototype.keyPressed = function (key) {
  if (!this._active || !this._sprite.canMove()) {
    return;
  }
  SpriteController.prototype.keyPressed.call(this, key);

  if (key == this._shootKey) {
    this._sprite.shoot();
  }
};

var Keys1P = {
  up: Keyboard.Key.UP,
  right: Keyboard.Key.RIGHT,
  down: Keyboard.Key.DOWN,
  left: Keyboard.Key.LEFT,
  shoot: Keyboard.Key.SPACE
};

var Keys2P = {
  up: Keyboard.Key.W,
  right: Keyboard.Key.D,
  down: Keyboard.Key.S,
  left: Keyboard.Key.A,
  shoot: Keyboard.Key.J
};
