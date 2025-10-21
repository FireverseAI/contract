import { ethers, getChainId } from 'hardhat'
import { DeployFunction } from 'hardhat-deploy/types'
import { HardhatRuntimeEnvironment } from 'hardhat/types'
import { FIR } from '../typechain'

const deployFunction: DeployFunction = async function ({ deployments, getNamedAccounts }: HardhatRuntimeEnvironment) {
  console.log('Running FirVerseStake3 deploy script')
  const { deploy } = deployments

  const { deployer } = await getNamedAccounts()
  console.log('Deployer:', deployer)

  const firToken = (await ethers.getContract('FIR')) as FIR

  // 1761091200 2025-10-22 00:00:00 UTC
  const start = 1761091200
  // 1766361600 2025-12-22 00:00:00 UTC
  const end = 1766361600

  const { address } = await deploy('FirVerseStake3', {
    from: deployer,
    log: true,
    deterministicDeployment: false,
    skipIfAlreadyDeployed: false,
    // waitConfirmations: 5,
    args: [firToken.address, start, end],
  })

  console.log('FirVerseStake3 deployed at ', address)
}

export default deployFunction

deployFunction.dependencies = ['FIR']

// deployFunction.skip = async () => {
//   return Promise.resolve(true)
// }

deployFunction.tags = ['FirVerseStake3']
