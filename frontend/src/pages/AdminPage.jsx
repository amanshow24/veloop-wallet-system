import { useCallback, useEffect, useState } from 'react';
import { Alert, LoadingState } from '../components/Feedback.jsx';
import api from '../services/api.js';
import { formatAmount, formatDate } from '../hooks/useCurrencyFormat.js';

const EMPTY_MUTATION = {
  targetUserId: '',
  currency: 'VES',
  amount: '',
  type: 'ADMIN_CREDIT',
  source: 'ADMIN_ADJUSTMENT',
  description: '',
};

function AdminPage() {
  const [tab, setTab] = useState('withdrawals');
  const [users, setUsers] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mutation, setMutation] = useState(EMPTY_MUTATION);
  const [rejectReason, setRejectReason] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [userResult, withdrawalResult, transactionResult] = await Promise.all([
        api.adminUsers({ limit: 100 }),
        api.adminWithdrawals({ limit: 100 }),
        api.adminTransactions({ limit: 100 }),
      ]);
      setUsers(userResult.users);
      setWithdrawals(withdrawalResult.withdrawals);
      setTransactions(transactionResult.transactions);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(userId, accountStatus) {
    setError('');
    try {
      await api.updateUserStatus(userId, accountStatus);
      setNotice(`User account set to ${accountStatus}.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function review(withdrawalId, action) {
    setError('');
    try {
      const body = action === 'reject'
        ? { reason: rejectReason[withdrawalId] || '' }
        : action === 'approve'
          ? { reviewNote: 'Approved in administration dashboard.' }
          : {};
      await api.reviewWithdrawal(withdrawalId, action, body);
      setNotice(`Withdrawal ${action === 'approve' ? 'approved' : action + 'ed'}.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function submitMutation(event) {
    event.preventDefault();
    setError('');
    try {
      const body = {
        ...mutation,
        amount: Number(mutation.amount),
      };
      if (mutation.type === 'ADMIN_DEBIT') {
        await api.walletDebit(body);
      } else {
        await api.walletCredit(body);
      }
      setNotice('Wallet balance updated and ledger entry created.');
      setMutation(EMPTY_MUTATION);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <LoadingState label="Loading administration data…" />;

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">Privileged operations</p>
          <h1>Administration</h1>
          <p className="muted-copy">Manage users, wallet balances, withdrawals, and ledger history.</p>
        </div>
        <button className="button button-secondary" type="button" onClick={() => void load()}>
          Refresh
        </button>
      </section>

      {error ? <Alert>{error}</Alert> : null}
      {notice ? <Alert><span>{notice}</span></Alert> : null}

      <div className="admin-tabs" role="tablist" aria-label="Administration sections">
        {['withdrawals', 'users', 'transactions', 'balances'].map((name) => (
          <button
            key={name}
            type="button"
            className={`admin-tab${tab === name ? ' active' : ''}`}
            onClick={() => setTab(name)}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'withdrawals' ? (
        <section className="panel table-scroll">
          <div className="panel-heading"><h2>Withdrawal requests</h2></div>
          <table className="transaction-table">
            <thead><tr><th>User</th><th>Amount</th><th>Status</th><th>Requested</th><th>Actions</th></tr></thead>
            <tbody>
              {withdrawals.map((item) => (
                <tr key={item.withdrawalId}>
                  <td>{item.userId}</td>
                  <td>{formatAmount(item.currencyAmount)} {item.currency}</td>
                  <td><span className={`status-badge status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                  <td>{formatDate(item.requestedAt)}</td>
                  <td>
                    {item.status === 'PENDING' ? (
                      <button className="button button-small button-primary" type="button" onClick={() => void review(item.withdrawalId, 'process')}>Process</button>
                    ) : null}
                    {item.status === 'PROCESSING' ? (
                      <div className="admin-action-row">
                        <button className="button button-small button-primary" type="button" onClick={() => void review(item.withdrawalId, 'approve')}>Approve</button>
                        <input
                          className="admin-reason"
                          aria-label="Rejection reason"
                          placeholder="Rejection reason"
                          value={rejectReason[item.withdrawalId] || ''}
                          onChange={(event) => setRejectReason((current) => ({ ...current, [item.withdrawalId]: event.target.value }))}
                        />
                        <button className="button button-small button-secondary" type="button" onClick={() => void review(item.withdrawalId, 'reject')}>Reject</button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === 'users' ? (
        <section className="panel table-scroll">
          <div className="panel-heading"><h2>Users</h2></div>
          <table className="transaction-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Wallet</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td><td>{item.email}</td><td>{item.role}</td>
                  <td>{item.accountStatus}</td>
                  <td>{item.wallet ? `VES ${formatAmount(item.wallet.ves)}` : 'Missing'}</td>
                  <td>
                    {item.role === 'USER' ? (
                      <button className="button button-small button-secondary" type="button"
                        onClick={() => void updateStatus(item.id, item.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}>
                        {item.accountStatus === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
                    ) : 'Protected role'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === 'transactions' ? (
        <section className="panel table-scroll">
          <div className="panel-heading"><h2>Transaction ledger</h2></div>
          <table className="transaction-table">
            <thead><tr><th>User</th><th>Type</th><th>Amount</th><th>Balance</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={item.transactionId}>
                  <td>{item.userId}</td><td>{item.type}</td>
                  <td>{formatAmount(item.amount)} {item.currency}</td>
                  <td>{formatAmount(item.balanceBefore)} → {formatAmount(item.balanceAfter)}</td>
                  <td>{item.status}</td><td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === 'balances' ? (
        <section className="panel">
          <div className="panel-heading"><h2>Wallet balance adjustment</h2></div>
          <form className="form-stack admin-mutation" onSubmit={submitMutation}>
            <label className="field">Target user
              <select value={mutation.targetUserId} onChange={(event) => setMutation((current) => ({ ...current, targetUserId: event.target.value }))} required>
                <option value="">Select user</option>
                {users.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.email})</option>)}
              </select>
            </label>
            <div className="admin-form-grid">
              <label className="field">Operation
                <select value={mutation.type} onChange={(event) => setMutation((current) => ({
                  ...current,
                  type: event.target.value,
                }))}>
                  <option value="ADMIN_CREDIT">Credit</option>
                  <option value="ADMIN_DEBIT">Debit</option>
                </select>
              </label>
              <label className="field">Currency
                <select value={mutation.currency} onChange={(event) => setMutation((current) => ({ ...current, currency: event.target.value }))}>
                  {['VES', 'SVES', 'GEMS', 'TOKENS', 'SPINS'].map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              </label>
              <label className="field">Amount
                <input type="number" min="1" value={mutation.amount} onChange={(event) => setMutation((current) => ({ ...current, amount: event.target.value }))} required />
              </label>
            </div>
            <label className="field">Description
              <input value={mutation.description} maxLength={300} onChange={(event) => setMutation((current) => ({ ...current, description: event.target.value }))} required />
            </label>
            <button className="button button-primary" type="submit">Apply adjustment</button>
          </form>
        </section>
      ) : null}
    </div>
  );
}

export default AdminPage;
