export const METHOD_IDS = {
  ethTransfer: '0xa9059cbb',
  tronTransfer: 'a9059cbb',
  ethTransferFrom: '0x23b872dd',
  tronTransferFrom: '23b872dd'
}

export const CONTRACT_ADDRESSES = {
  tronUSDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
  tronHexUSDT: '41a614f803b6fd780986a42c78ec9c7f77e6ded13c',
  ethUSDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7'
}

export const ABI = {
  logInputs: [{
    'type': 'address',
    'name': 'from',
    'indexed': true
  }, {
    'type': 'address',
    'name': 'to',
    'indexed': true
  }, {
    'type': 'uint256',
    'name': 'value'
  }],
  balanceOf: [{
    'name': 'balanceOf',
    'type': 'function',
    'inputs': [{
      'name': '_owner',
      'type': 'address'
    }],
    'outputs': [{
      'name': 'balance',
      'type': 'uint256'
    }]
  }],
  symbol: {
    'constant': true,
    'inputs': [],
    'name': 'symbol',
    'outputs': [{
      'name': '',
      'type': 'string'
    }],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  decimals: {
    'constant': true,
    'inputs': [],
    'name': 'decimals',
    'outputs': [{
      'name': '',
      'type': 'uint8'
    }],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  transfer: {
    'constant': false,
    'outputs': [{
      'name': 'to',
      'type': 'address'
    }, {
      'name': 'value',
      'type': 'uint256'
    }],
    'name': 'transfer',
    'payable': false,
    'stateMutability': 'nonpayable',
    'type': 'function'
  },
  transferFrom: {
    'constant': false,
    'outputs': [{
      'name': 'from',
      'type': 'address'
    }, {
      'name': 'to',
      'type': 'address'
    }, {
      'name': 'value',
      'type': 'uint256'
    }],
    'name': 'transferFrom',
    'payable': false,
    'stateMutability': 'nonpayable',
    'type': 'function'
  }
}

export const ETH_ABI = [
  {
    'constant': true,
    'inputs': [],
    'name': 'name',
    'outputs': [
      {
        'name': '',
        'type': 'string'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'constant': false,
    'inputs': [
      {
        'name': '_spender',
        'type': 'address'
      },
      {
        'name': '_value',
        'type': 'uint256'
      }
    ],
    'name': 'approve',
    'outputs': [
      {
        'name': '',
        'type': 'bool'
      }
    ],
    'payable': false,
    'stateMutability': 'nonpayable',
    'type': 'function'
  },
  {
    'constant': true,
    'inputs': [],
    'name': 'totalSupply',
    'outputs': [
      {
        'name': '',
        'type': 'uint256'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'constant': false,
    'inputs': [
      {
        'name': '_from',
        'type': 'address'
      },
      {
        'name': '_to',
        'type': 'address'
      },
      {
        'name': '_value',
        'type': 'uint256'
      }
    ],
    'name': 'transferFrom',
    'outputs': [
      {
        'name': '',
        'type': 'bool'
      }
    ],
    'payable': false,
    'stateMutability': 'nonpayable',
    'type': 'function'
  },
  {
    'constant': true,
    'inputs': [],
    'name': 'decimals',
    'outputs': [
      {
        'name': '',
        'type': 'uint8'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'constant': true,
    'inputs': [
      {
        'name': '_owner',
        'type': 'address'
      }
    ],
    'name': 'balanceOf',
    'outputs': [
      {
        'name': 'balance',
        'type': 'uint256'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'constant': true,
    'inputs': [],
    'name': 'symbol',
    'outputs': [
      {
        'name': '',
        'type': 'string'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'constant': false,
    'inputs': [
      {
        'name': '_to',
        'type': 'address'
      },
      {
        'name': '_value',
        'type': 'uint256'
      }
    ],
    'name': 'transfer',
    'outputs': [
      {
        'name': '',
        'type': 'bool'
      }
    ],
    'payable': false,
    'stateMutability': 'nonpayable',
    'type': 'function'
  },
  {
    'constant': true,
    'inputs': [
      {
        'name': '_owner',
        'type': 'address'
      },
      {
        'name': '_spender',
        'type': 'address'
      }
    ],
    'name': 'allowance',
    'outputs': [
      {
        'name': '',
        'type': 'uint256'
      }
    ],
    'payable': false,
    'stateMutability': 'view',
    'type': 'function'
  },
  {
    'payable': true,
    'stateMutability': 'payable',
    'type': 'fallback'
  },
  {
    'anonymous': false,
    'inputs': [
      {
        'indexed': true,
        'name': 'owner',
        'type': 'address'
      },
      {
        'indexed': true,
        'name': 'spender',
        'type': 'address'
      },
      {
        'indexed': false,
        'name': 'value',
        'type': 'uint256'
      }
    ],
    'name': 'Approval',
    'type': 'event'
  },
  {
    'anonymous': false,
    'inputs': [
      {
        'indexed': true,
        'name': 'from',
        'type': 'address'
      },
      {
        'indexed': true,
        'name': 'to',
        'type': 'address'
      },
      {
        'indexed': false,
        'name': 'value',
        'type': 'uint256'
      }
    ],
    'name': 'Transfer',
    'type': 'event'
  }
]
