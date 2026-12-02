/* MIMI MAFIA mansion geometry. Shared by the renderer and authoritative engine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MimiWorld = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var width = 2400;
  var height = 1700;
  var playerRadius = 14;
  // The order is also the mission room order: mission id % 11.
  var rooms = [
    { id: 'ballroom', name: '무도회장', x: 810, y: 690, w: 750, h: 380, color: '#b79373' },
    { id: 'library', name: '서재', x: 120, y: 130, w: 530, h: 330, color: '#8f7865' },
    { id: 'lounge', name: '응접실', x: 750, y: 100, w: 460, h: 350, color: '#ac8987' },
    { id: 'security', name: '보안실', x: 1340, y: 160, w: 350, h: 310, color: '#7b9494' },
    { id: 'electrical', name: '전기실', x: 1830, y: 100, w: 440, h: 370, color: '#b2a077' },
    { id: 'storage', name: '창고', x: 100, y: 1360, w: 440, h: 240, color: '#a28d76' },
    { id: 'greenhouse', name: '온실', x: 80, y: 720, w: 520, h: 330, color: '#8caa86' },
    { id: 'infirmary', name: '의무실', x: 1780, y: 740, w: 500, h: 290, color: '#b5beb1' },
    { id: 'garden', name: '정원', x: 680, y: 1340, w: 500, h: 260, color: '#7f9b77' },
    { id: 'boiler', name: '보일러실', x: 1300, y: 1330, w: 400, h: 260, color: '#a98068' },
    { id: 'workshop', name: '작업실', x: 1860, y: 1330, w: 430, h: 270, color: '#a69b80' }
  ];
  // Corridors overlap the rooms, not merely touch their walls. Their union is
  // the floor; there are no invisible door collisions or disconnected islands.
  var corridors = [
    { x: 180, y: 530, w: 2040, h: 120 },
    { x: 340, y: 430, w: 130, h: 150 },
    { x: 910, y: 420, w: 130, h: 150 },
    { x: 1450, y: 430, w: 130, h: 150 },
    { x: 2000, y: 430, w: 130, h: 150 },
    { x: 650, y: 580, w: 140, h: 650 },
    { x: 1610, y: 580, w: 140, h: 650 },
    { x: 440, y: 850, w: 1520, h: 120 },
    { x: 1130, y: 610, w: 130, h: 130 },
    { x: 200, y: 1160, w: 2000, h: 120 },
    { x: 1130, y: 1030, w: 130, h: 190 },
    { x: 300, y: 1020, w: 130, h: 190 },
    { x: 2000, y: 1000, w: 130, h: 200 },
    { x: 290, y: 1240, w: 120, h: 180 },
    { x: 860, y: 1240, w: 130, h: 150 },
    { x: 1440, y: 1240, w: 130, h: 140 },
    { x: 2030, y: 1240, w: 130, h: 140 }
  ];
  var obstacles = [
    { x: 1050, y: 805, w: 100, h: 70, kind: 'piano' },
    { x: 1320, y: 910, w: 100, h: 65, kind: 'table' },
    { x: 270, y: 245, w: 140, h: 60, kind: 'bookshelf' },
    { x: 945, y: 240, w: 100, h: 65, kind: 'sofa' },
    { x: 1470, y: 280, w: 85, h: 65, kind: 'desk' },
    { x: 1990, y: 245, w: 100, h: 65, kind: 'generator' },
    { x: 270, y: 1450, w: 90, h: 55, kind: 'crates' },
    { x: 270, y: 830, w: 115, h: 65, kind: 'planter' },
    { x: 1980, y: 845, w: 100, h: 55, kind: 'bed' },
    { x: 880, y: 1440, w: 100, h: 65, kind: 'fountain' },
    { x: 1450, y: 1435, w: 95, h: 60, kind: 'boiler' },
    { x: 2025, y: 1435, w: 100, h: 65, kind: 'workbench' }
  ];
  var stationKinds = ['music', 'book', 'tea', 'security', 'electric', 'crate', 'plant', 'medical', 'garden', 'boiler', 'tool'];
  var stations = [];
  for (var id = 0; id < 48; id += 1) {
    var room = rooms[id % rooms.length];
    var slot = Math.floor(id / rooms.length);
    var points = [
      [room.x + 65, room.y + 65],
      [room.x + room.w - 65, room.y + 65],
      [room.x + 65, room.y + room.h - 65],
      [room.x + room.w - 65, room.y + room.h - 65],
      [room.x + room.w / 2, room.y + 60]
    ];
    stations.push({ id: id, x: points[slot][0], y: points[slot][1], room: room.id, kind: stationKinds[id % rooms.length] });
  }
  var stationColliders = stations.map(function (station) {
    return { x: station.x - 14, y: station.y - 12, w: 28, h: 24, kind: 'station', missionId: station.id };
  });
  var solids = obstacles.concat(stationColliders);
  var vents = [
    { x: 200, y: 360 },
    { x: 2130, y: 390 },
    { x: 240, y: 1540 },
    { x: 2155, y: 1515 }
  ];
  var spawn = { x: 1190, y: 900 };
  var meeting = { x: 1190, y: 900 };
  // Repair controls are separate from mission stations, so either role can use
  // them without a particular mission assignment. Both reactor panels are needed.
  var systems = {
    lights: { x: 2050, y: 175, room: 'electrical', kind: 'lights' },
    reactor: [
      { x: 1500, y: 1385, room: 'boiler', kind: 'reactor' },
      { x: 2075, y: 1385, room: 'workshop', kind: 'reactor' }
    ]
  };

  function inRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }
  function floorAt(x, y) {
    for (var i = 0; i < rooms.length; i += 1) if (inRect(x, y, rooms[i])) return true;
    for (var j = 0; j < corridors.length; j += 1) if (inRect(x, y, corridors[j])) return true;
    return false;
  }
  // Point geometry is also used for line-of-sight. Unlike walkable(), it does
  // not inflate walls by a character radius.
  function pointWalkable(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !floorAt(x, y)) return false;
    return !solids.some(function (obstacle) { return inRect(x, y, obstacle); });
  }
  function walkable(x, y, ghost) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (x < playerRadius || y < playerRadius || x > width - playerRadius || y > height - playerRadius) return false;
    if (ghost) return true;
    var r = playerRadius;
    var diagonal = r * Math.SQRT1_2;
    var offsets = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [diagonal, diagonal], [diagonal, -diagonal], [-diagonal, diagonal], [-diagonal, -diagonal]];
    for (var i = 0; i < offsets.length; i += 1) {
      if (!floorAt(x + offsets[i][0], y + offsets[i][1])) return false;
    }
    for (var j = 0; j < solids.length; j += 1) {
      var o = solids[j];
      var nearX = Math.max(o.x, Math.min(x, o.x + o.w));
      var nearY = Math.max(o.y, Math.min(y, o.y + o.h));
      if ((x - nearX) * (x - nearX) + (y - nearY) * (y - nearY) <= r * r) return false;
    }
    return true;
  }
  function roomAt(x, y) {
    for (var i = 0; i < rooms.length; i += 1) if (inRect(x, y, rooms[i])) return rooms[i];
    return null;
  }
  function approachPoint(target, from) {
    // Objects themselves are solid. Choose a walkable spot within use range,
    // preferring the side nearest the approaching character when supplied.
    var offsets = [[0, 60], [0, -60], [-60, 0], [60, 0], [-48, 48], [48, 48], [-48, -48], [48, -48]];
    var candidates = offsets.map(function (offset) { return { x: target.x + offset[0], y: target.y + offset[1] }; })
      .filter(function (point) { return walkable(point.x, point.y); });
    if (from) candidates.sort(function (a, b) {
      return Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y);
    });
    return candidates[0] || null;
  }
  return {
    width: width, height: height, playerRadius: playerRadius,
    rooms: rooms, corridors: corridors, obstacles: obstacles, stations: stations,
    vents: vents, spawn: spawn, meeting: meeting, systems: systems,
    stationColliders: stationColliders, approachPoint: approachPoint,
    walkable: walkable, pointWalkable: pointWalkable, roomAt: roomAt
  };
});
