import {CAR_START,MAP_BOUNDS,hitsBuilding,onPavement,lakeBlocked} from './world-layout.mjs';
// Frame-rate independent arcade handling. World units are metres.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const approach = (x, target, delta) =>
  x < target ? Math.min(x + delta, target) : Math.max(x - delta, target);
const blend = (x, target, rate, dt) => target + (x - target) * Math.exp(-rate * dt);

export function resetVehicle() {
  return { ...CAR_START, speed: 0, steer: 0, vx: 0, vz: 0, shiftDelay: 0, lastDrive: 0 };
}

export function isRoad(x, z) {
  return onPavement(x,z);
}

export function stepVehicle(car, input, dt, obstacle=null) {
  const desired = Number(input.forward) - Number(input.reverse);
  const leftRight = Number(input.left) - Number(input.right);
  // Substeps keep braking and turning consistent even when the render rate drops.
  const steps = Math.max(1, Math.ceil(dt / (1/120) - 1e-9));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const road = isRoad(car.x, car.z);
    const cap = desired < 0 ? (road ? 7 : 5) : (road ? 23 : 10);
    const speed = Math.abs(car.speed);
    const braking = speed > 0 && desired !== 0 && desired !== Math.sign(car.speed);
    if (!desired) { car.shiftDelay = 0; car.lastDrive = 0; }
    if (braking) {
      car.speed = approach(car.speed, 0, (road ? 29 : 23) * h);
      if (car.speed === 0) car.shiftDelay = .16;
    } else if (car.shiftDelay > 0 && desired === car.lastDrive) {
      car.shiftDelay = Math.max(0, car.shiftDelay - h);
    } else if (desired) {
      car.shiftDelay = 0;
      const power = desired > 0 ? (road ? 13 : 8) : 8;
      car.speed = approach(car.speed, desired * cap, power * h * (speed > cap ? 1.8 : 1 - .55 * speed / cap));
    } else {
      car.speed = approach(car.speed, 0, h * (2.5 + speed * (road ? .34 : .62)));
    }
    car.lastDrive = desired;
    // Steering stays nimble at parking speeds, but smaller inputs are enough at speed.
    car.steer = blend(car.steer, leftRight, leftRight ? 8 : 11, h);
    const speedFactor = Math.abs(car.speed) / (3.1 + Math.abs(car.speed));
    const speedLimit = 2.22 - .91 * Math.min(1, Math.abs(car.speed) / 23);
    const oldYaw=car.yaw;
    car.yaw += car.steer * speedFactor * speedLimit * Math.sign(car.speed) * h;
    const dx = -Math.sin(car.yaw), dz = -Math.cos(car.yaw);
    const slip = blend(car.vx * dz - car.vz * dx, 0, road ? 12 : 8, h);
    car.vx = dx * car.speed + dz * slip;
    car.vz = dz * car.speed - dx * slip;
    if (car.speed === 0 && Math.abs(slip) < .04) car.vx = car.vz = 0;
    const x = car.x + car.vx * h, z = car.z + car.vz * h;
    const safeX=clamp(x,-MAP_BOUNDS.x,MAP_BOUNDS.x),safeZ=clamp(z,MAP_BOUNDS.minZ,MAP_BOUNDS.z);
    const trafficBlocked=obstacle?.(safeX,safeZ,car.yaw);
    if(trafficBlocked)car.yaw=oldYaw;
    const blocked=trafficBlocked||hitsBuilding(safeX,safeZ)||lakeBlocked(safeX,safeZ)||[[-.85,-2.03],[-.85,2.03],[.85,-2.03],[.85,2.03]].some(([u,v])=>lakeBlocked(safeX+u*Math.cos(car.yaw)+v*Math.sin(car.yaw),safeZ-u*Math.sin(car.yaw)+v*Math.cos(car.yaw)));
    if(!blocked){car.x=safeX;car.z=safeZ;}
    if(blocked||x!==safeX||z!==safeZ)car.speed=car.vx=car.vz=0;
  }
  return car;
}
