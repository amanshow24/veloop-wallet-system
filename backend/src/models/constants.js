const WALLET_CURRENCIES = ['VES', 'SVES', 'GEMS', 'TOKENS', 'SPINS'];

const TRANSACTION_TYPES = [
  'CREDIT',
  'DEBIT',
  'REWARD',
  'BONUS',
  'REFERRAL',
  'DAILY_REWARD',
  'AD_REWARD',
  'GAME_REWARD',
  'ADMIN_CREDIT',
  'EXCHANGE_CREDIT',
  'WITHDRAWAL',
  'EXCHANGE_DEBIT',
  'ADMIN_DEBIT',
  'CORRECTION',
];

const CURRENCY_RULES = {
  VES: {
    label: 'VELOOP VES',
    earning: 'Rewards, bonuses, referrals, daily rewards, ads, games, and exchanges.',
    debit: 'Withdrawals, exchanges, corrections, and administrator adjustments.',
    redemption: 'Redeemable through configured payout options.',
  },
  SVES: {
    label: 'Staked VES',
    earning: 'Staking rewards and administrator-program rewards.',
    debit: 'Exchanges, corrections, and administrator adjustments.',
    redemption: 'May be exchanged or redeemed only when a payout option is configured.',
  },
  GEMS: {
    label: 'Gems',
    earning: 'Games, ads, referrals, bonuses, and administrator rewards.',
    debit: 'Exchanges, game purchases, corrections, and administrator adjustments.',
    redemption: 'Redeemable only when a configured payout option accepts Gems.',
  },
  TOKENS: {
    label: 'Tokens',
    earning: 'Reward programs, referrals, games, bonuses, and administrator rewards.',
    debit: 'Exchanges, purchases, corrections, and administrator adjustments.',
    redemption: 'Redeemable only when a configured payout option accepts Tokens.',
  },
  SPINS: {
    label: 'Spins',
    earning: 'Daily rewards, games, bonuses, promotions, and administrator grants.',
    debit: 'Game/reward spins, exchanges, corrections, and administrator adjustments.',
    redemption: 'Not a direct payout currency unless explicitly configured.',
  },
};

module.exports = { CURRENCY_RULES, TRANSACTION_TYPES, WALLET_CURRENCIES };
