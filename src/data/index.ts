import type { Currency } from './schema.ts'
import { THB } from './currencies/THB.ts'
import { JPY } from './currencies/JPY.ts'
import { KRW } from './currencies/KRW.ts'
import { TWD } from './currencies/TWD.ts'
import { VND } from './currencies/VND.ts'
import { IDR } from './currencies/IDR.ts'
import { MYR } from './currencies/MYR.ts'
import { SGD } from './currencies/SGD.ts'
import { PHP } from './currencies/PHP.ts'
import { HKD } from './currencies/HKD.ts'
import { CNY } from './currencies/CNY.ts'
import { USD } from './currencies/USD.ts'
import { EUR } from './currencies/EUR.ts'
import { GBP } from './currencies/GBP.ts'
import { AUD } from './currencies/AUD.ts'

/** Every shipped currency, in picker order. Add new files here. */
export const ALL_CURRENCIES: Currency[] = [THB, JPY, KRW, TWD, VND, IDR, MYR, SGD, PHP, HKD, CNY, USD, EUR, GBP, AUD]
