import { 
  Users, 
  Clock, 
  Database, 
  TrendingUp, 
  MoreVertical,
  Settings
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import Badge from '../../components/ui/Badge';

const data = [
  { name: 'Mon', users: 4000, reqs: 2400 },
  { name: 'Tue', users: 3000, reqs: 1398 },
  { name: 'Wed', users: 2000, reqs: 9800 },
  { name: 'Thu', users: 2780, reqs: 3908 },
  { name: 'Fri', users: 1890, reqs: 4800 },
  { name: 'Sat', users: 2390, reqs: 3800 },
  { name: 'Sun', users: 3490, reqs: 4300 },
];

const AdminDashboard = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-dark-bg">System Analytics</h1>
        <p className="text-slate-500">Global overview of SmartPlace AI performance and user growth.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Users", val: "54.2k", icon: <Users />, color: "text-blue-500", bg: "bg-blue-50", growth: "+12%" },
          { label: "Daily Requests", val: "1.2M", icon: <TrendingUp />, color: "text-green-500", bg: "bg-green-50", growth: "+5.4%" },
          { label: "Avg Response", val: "1,420ms", icon: <Clock />, color: "text-purple-500", bg: "bg-purple-50", growth: "-2.1%" },
          { label: "API Usage", val: "84%", icon: <Database />, color: "text-orange-500", bg: "bg-orange-50", growth: "Stable" },
        ].map((stat, i) => (
          <Card key={i}>
            <CardBody className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center`}>
                {stat.icon}
              </div>
              <div className="flex-1">
                <div className="text-sm text-slate-500">{stat.label}</div>
                <div className="text-2xl font-bold">{stat.val}</div>
              </div>
              <div className={`text-xs font-bold ${stat.growth.startsWith('+') ? 'text-green-500' : stat.growth.startsWith('-') ? 'text-red-500' : 'text-slate-400'}`}>
                {stat.growth}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <Card className="lg:col-span-2">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-lg">Traffic Overview</h3>
            <select className="bg-slate-50 border-none rounded-lg text-sm px-3 py-1 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <CardBody className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="users" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* User Activity */}
        <Card>
          <div className="p-6 border-b border-slate-50">
            <h3 className="font-bold text-lg">Live Reports</h3>
          </div>
          <CardBody className="space-y-6">
            {[
              { user: "Alex J.", action: "Reported 'Quiet' for Urban Grind", time: "2m ago", status: "Verified" },
              { user: "Maria R.", action: "Added new place: Sun Terrace", time: "15m ago", status: "Pending" },
              { user: "Dev K.", action: "Alert: Central Park Safety", time: "1h ago", status: "Warning" },
              { user: "Sam H.", action: "Verified wifi at Blue Bottle", time: "2h ago", status: "Verified" },
            ].map((report, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex-shrink-0" />
                <div className="flex-1 space-y-1">
                  <div className="text-sm font-bold">{report.user}</div>
                  <div className="text-xs text-slate-500 leading-tight">{report.action}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-slate-400">{report.time}</span>
                    <Badge variant={report.status === 'Verified' ? 'secondary' : report.status === 'Warning' ? 'danger' : 'slate'} className="text-[8px] py-0">
                      {report.status}
                    </Badge>
                  </div>
                </div>
                <button className="text-slate-300 hover:text-slate-600"><MoreVertical size={16} /></button>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* User Table */}
      <Card>
        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-lg">User Management</h3>
          <div className="flex gap-2">
            <input type="text" placeholder="Search users..." className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-1 text-sm outline-none" />
            <Button size="sm">Export CSV</Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Usage</th>
                <th className="px-6 py-4">Last Active</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {[
                { name: "John Doe", email: "john@example.com", status: "Active", usage: "High", active: "Just now" },
                { name: "Sarah Smith", email: "sarah@example.com", status: "Active", usage: "Medium", active: "2h ago" },
                { name: "Michael King", email: "mike@corp.com", status: "Banned", usage: "Low", active: "3 days ago" },
              ].map((user, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold">{user.name}</div>
                    <div className="text-xs text-slate-500">{user.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={user.status === 'Active' ? 'secondary' : 'danger'}>{user.status}</Badge>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">{user.usage}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{user.active}</td>
                  <td className="px-6 py-4">
                    <button className="p-2 text-slate-400 hover:text-primary transition-colors"><Settings size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
