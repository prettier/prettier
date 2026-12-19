function a(): void /* Comment */
{}
function a2<T>(): T /* Comment */
{}
function a3<T>() /* Comment */
{}
function a4(x: string): x is number /* Comment */
{}
function r1(): void /* Comment */ {}
function b1() /* Comment */
: void {}

class C {
  m<T>() /* Comment */
  {}
  m2(): void /* Comment */
  {}
  #pm<T>(): void /* Comment */
  {}
  constructor(public x: number) /* Comment */
  {}
}

class A implements B /* Comment */
{}
interface I /* Comment */
{}
