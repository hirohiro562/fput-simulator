// FPU-beta 1D periodic lattice, mass = 1, linear spring constant = 1.
// State variables q_i are displacements from equilibrium lattice positions.
// Equation of motion: q_i'' = (q_{i+1}-q_i) + beta*(q_{i+1}-q_i)^3
//                            - (q_i-q_{i-1}) - beta*(q_i-q_{i-1})^3
export class FPUChain {
  n: number;
  beta: number;
  q: Float64Array;
  v: Float64Array;
  time: number;

  private q0: Float64Array;
  private v0: Float64Array;
  private accelA: Float64Array;
  private accelB: Float64Array;
  private vHalf: Float64Array;

  constructor(n: number, beta: number) {
    this.n = n;
    this.beta = beta;
    this.time = 0;
    this.q = new Float64Array(n);
    this.v = new Float64Array(n);
    this.q0 = new Float64Array(n);
    this.v0 = new Float64Array(n);
    this.accelA = new Float64Array(n);
    this.accelB = new Float64Array(n);
    this.vHalf = new Float64Array(n);
  }

  resize(n: number): void {
    this.n = n;
    this.time = 0;
    this.q = new Float64Array(n);
    this.v = new Float64Array(n);
    this.q0 = new Float64Array(n);
    this.v0 = new Float64Array(n);
    this.accelA = new Float64Array(n);
    this.accelB = new Float64Array(n);
    this.vHalf = new Float64Array(n);
  }

  setInitialCondition(q: ArrayLike<number>, v: ArrayLike<number>): void {
    this.q0.set(q);
    this.v0.set(v);
    this.reset();
  }

  reset(): void {
    this.q.set(this.q0);
    this.v.set(this.v0);
    this.time = 0;
  }

  setDisplacement(index: number, value: number): void {
    this.q[index] = value;
    this.v[index] = 0;
  }

  private computeAccel(q: Float64Array, out: Float64Array): void {
    const n = this.n;
    const beta = this.beta;
    for (let i = 0; i < n; i++) {
      const ip1 = i + 1 === n ? 0 : i + 1;
      const im1 = i === 0 ? n - 1 : i - 1;
      const rRight = q[ip1] - q[i];
      const rLeft = q[i] - q[im1];
      const fRight = rRight + beta * rRight * rRight * rRight;
      const fLeft = rLeft + beta * rLeft * rLeft * rLeft;
      out[i] = fRight - fLeft;
    }
  }

  // Second-order symplectic (velocity Verlet) step.
  step(dt: number): void {
    const n = this.n;
    this.computeAccel(this.q, this.accelA);
    for (let i = 0; i < n; i++) {
      this.vHalf[i] = this.v[i] + 0.5 * dt * this.accelA[i];
      this.q[i] += dt * this.vHalf[i];
    }
    this.computeAccel(this.q, this.accelB);
    for (let i = 0; i < n; i++) {
      this.v[i] = this.vHalf[i] + 0.5 * dt * this.accelB[i];
    }
    this.time += dt;
  }

  energy(): number {
    const n = this.n;
    let kinetic = 0;
    let potential = 0;
    for (let i = 0; i < n; i++) {
      kinetic += 0.5 * this.v[i] * this.v[i];
      const ip1 = i + 1 === n ? 0 : i + 1;
      const r = this.q[ip1] - this.q[i];
      const r2 = r * r;
      potential += 0.5 * r2 + 0.25 * this.beta * r2 * r2;
    }
    return kinetic + potential;
  }
}
