function PlayerTankControllerFactory(eventManager) {
  this._eventManager = eventManager;
  this._eventManager.addSubscriber(this, [PlayerTankFactory.Event.PLAYER_TANK_CREATED]);
}

PlayerTankControllerFactory.prototype.notify = function (event) {
  if (event.name == PlayerTankFactory.Event.PLAYER_TANK_CREATED) {
    this.create(event.tank);
  }
};

PlayerTankControllerFactory.prototype.create = function (tank) {
  var keys;
  if (tank.getPlayerId() === 2) {
    keys = Keys2P;
  } else {
    keys = Keys1P;
  }
  var controller = new TankController(this._eventManager, tank, keys);
  return controller;
};
