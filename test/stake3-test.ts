import { expect } from 'chai'
import { ethers } from 'hardhat'
import { parseEther } from 'ethers/lib/utils'
import { takeSnapshot, SnapshotRestorer, time } from '@nomicfoundation/hardhat-network-helpers'
import { deployContract } from './utils/contracts'
import { getWalletWithEther } from './utils/impersonate'
import { Wallet } from 'ethers'

import { FirVerseStake3, FIR } from '../typechain'

describe('FirVerseStake3', function () {
  let owner: any, user0: Wallet, user1: Wallet, user2: Wallet
  let fir: FIR, staking: FirVerseStake3
  let snapshot: SnapshotRestorer

  const ONE_DAY = 86400

  before(async () => {
    owner = await ethers.getNamedSigner('deployer')
    user0 = await getWalletWithEther()
    user1 = await getWalletWithEther()
    user2 = await getWalletWithEther()

    fir = (await deployContract('FIR', ['FIR Token', 'FIR', parseEther('1000000000'), owner.address])) as FIR

    const now = await time.latest()
    const start = now + ONE_DAY
    const end = now + 2 * ONE_DAY
    staking = (await deployContract('FirVerseStake3', [fir.address, start, end])) as FirVerseStake3

    await fir.transfer(user0.address, parseEther('10000'))
    await fir.connect(user0).approve(staking.address, ethers.constants.MaxUint256)

    snapshot = await takeSnapshot()
  })

  beforeEach(async () => {
    await snapshot.restore()
  })

  it(`Stake`, async () => {
    
    const now = await time.latest()
    await staking.updateStakeTime(now, now + ONE_DAY)
    time.setNextBlockTimestamp(now + ONE_DAY - 1)

    await staking.connect(user0).stake(parseEther('1000'))
    
    expect(await fir.balanceOf(staking.address)).to.equal(parseEther('1000'))
    expect(await fir.balanceOf(user0.address)).to.equal(parseEther('10000').sub(parseEther('1000')))

    await staking.connect(user0).stake(parseEther('1000'))

    expect(await fir.balanceOf(staking.address)).to.equal(parseEther('2000'))
    expect(await fir.balanceOf(user0.address)).to.equal(parseEther('10000').sub(parseEther('2000')))

    console.log('stakeInfo', await staking.stakes(user0.address))
  })

  it('Unstake', async () => {
    time.setNextBlockTimestamp(await staking.stakeStartTime())

    await staking.connect(user0).stake(parseEther('1000'))
    
    time.setNextBlockTimestamp(await staking.stakeEndTime())

    await staking.batchUpdateCanUnstakeAmount([user0.address], [parseEther('1000')])

    await staking.connect(user0).unstake()

    await expect(staking.connect(user0).unstake()).to.be.revertedWith('No unstake amount')

    const bal = await fir.balanceOf(user0.address)
    expect(bal).to.equal(parseEther('10000'))

    console.log('stakeInfo', await staking.stakes(user0.address))
  })
  
  it('Owner withdraw', async () => {
    time.setNextBlockTimestamp(await staking.stakeStartTime())

    await staking.connect(user0).stake(parseEther('1000'))

    const beforeOwnerBalance = await fir.balanceOf(owner.address)
    await staking.connect(owner).ownerWithdraw(parseEther('1000'))
    
    expect(await fir.balanceOf(owner.address)).to.equal(beforeOwnerBalance.add(parseEther('1000')))
  })
})
