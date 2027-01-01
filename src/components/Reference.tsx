import type { ComponentType } from 'react'
import type { Method } from '../engine/types'
import { EnglishReference } from './reference/EnglishReference'
import { ZhuyinReference } from './reference/ZhuyinReference'
import { PinyinReference } from './reference/PinyinReference'

const REFERENCES: Record<Method, ComponentType> = {
  english: EnglishReference,
  zhuyin: ZhuyinReference,
  pinyin: PinyinReference,
}

export function Reference({ method }: { method: Method }) {
  const Content = REFERENCES[method]
  return <Content />
}
