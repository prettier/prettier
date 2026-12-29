type MultiLine = {
  foo: boolean
  bar: boolean
}

type MultiLineSingle = {
  foo: boolean
}

type Exact = {|
  foo: boolean
  bar: boolean
|}

type Inexact = {
  foo: boolean
  bar: boolean
  ...
}

type WithSpread = {
  ...Base
  foo: boolean
}

type InterfaceType = interface {
  foo: boolean
  bar: boolean
}

type SingleLine = { foo: boolean }

type Empty = {}

type InexactEmpty = { ... }
