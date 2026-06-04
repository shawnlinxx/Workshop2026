function SpriteController(eventManager, sprite, keys) {
  this._eventManager = eventManager;
  this._eventManager.addSubscriber(this, [Keyboard.Event.KEY_PRESSED, Keyboard.Event.KEY_RELEASED]);
  this._sprite = sprite;
  this._keys = keys || {
    up: Keyboard.Key.UP,
    right: Keyboard.Key.RIGHT,
    down: Keyboard.Key.DOWN,
    left: Keyboard.Key.LEFT
  };
  this._pauseListener = new PauseListener(this._eventManager);
}

SpriteController.prototype.notify = function (event) {
  if (event.name == Keyboard.Event.KEY_PRESSED && !this._pauseListener.isPaused()) {
    this.keyPressed(event.key);
  }
  else if (event.name == Keyboard.Event.KEY_RELEASED) {
    this.keyReleased(event.key);
  }
};

SpriteController.prototype.keyPressed = function (key) {
  if (key == this._keys.left) {
    this._sprite.setDirection(Sprite.Direction.LEFT);
    this._sprite.toNormalSpeed();
  }
  else if (key == this._keys.right) {
    this._sprite.setDirection(Sprite.Direction.RIGHT);
    this._sprite.toNormalSpeed();
  }
  else if (key == this._keys.up) {
    this._sprite.setDirection(Sprite.Direction.UP);
    this._sprite.toNormalSpeed();
  }
  else if (key == this._keys.down) {
    this._sprite.setDirection(Sprite.Direction.DOWN);
    this._sprite.toNormalSpeed();
  }
};

SpriteController.prototype.keyReleased = function (key) {
  if (this._sprite.getDirection() == Sprite.Direction.LEFT && key == this._keys.left ||
      this._sprite.getDirection() == Sprite.Direction.RIGHT && key == this._keys.right ||
      this._sprite.getDirection() == Sprite.Direction.UP && key == this._keys.up ||
      this._sprite.getDirection() == Sprite.Direction.DOWN && key == this._keys.down) {
    this._sprite.stop();
  }
};
