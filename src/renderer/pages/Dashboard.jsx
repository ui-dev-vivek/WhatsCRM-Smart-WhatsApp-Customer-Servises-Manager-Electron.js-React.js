
import React, { useState, useEffect } from 'react';
import { 
  FaUsers, FaFileAlt, FaRupeeSign, FaFileInvoice, FaCogs, FaUserPlus, 
  FaWhatsapp, FaChartLine, FaCalendarAlt, FaExclamationTriangle,
  FaCheckCircle, FaClock, FaTags, FaBuilding, FaPhone, FaEnvelope
} from 'react-icons/fa';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { toast } from 'react-toastify';
import DashboardCard from '../components/DashboardCard';
import customerService from '../services/customerService';
import invoiceService from '../services/invoiceService';
import serviceService from '../services/serviceService';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    customers: 0,
    activeCustomers: 0,
    newCustomersThisMonth: 0,
    services: 0,
    activeServices: 0,
    serviceCategories: 0,
    invoices: 0,
    paidInvoices: 0,
    pendingInvoices: 0,
    overdueInvoices: 0,
    totalRevenue: 0,
    pendingAmount: 0,
    paidAmount: 0,
    thisMonthRevenue: 0,
    lastMonthRevenue: 0,
    avgInvoiceValue: 0,
    topCustomers: [],
    recentInvoices: [],
    upcomingDueDates: [],
    servicePerformance: [],
    whatsappStats: {
      totalMessagesSent: 0,
      templatesUsed: 0,
      lastMessageDate: null
    }
  });
  
  const [chartData, setChartData] = useState({
    monthlyRevenue: [],
    invoiceStatus: [],
    serviceCategories: [],
    customerGrowth: []
  });
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load all data
      const [customers, services, invoices] = await Promise.all([
        customerService.getAll(),
        serviceService.getAll(),
        invoiceService.getAll()
      ]);

      // Calculate customer metrics
      const activeCustomers = customers.filter(c => c.status === 'active' || !c.status).length;
      const now = new Date();
      const thisMonth = now.getMonth();
      const thisYear = now.getFullYear();
      
      const newCustomersThisMonth = customers.filter(customer => {
        const custDate = new Date(customer.created_at);
        return custDate.getMonth() === thisMonth && custDate.getFullYear() === thisYear;
      }).length;

      // Calculate service metrics
      const activeServices = services.filter(s => s.status === 'active' || !s.status).length;
      const serviceCategories = [...new Set(services.map(s => s.category).filter(Boolean))].length;

      // Calculate invoice metrics
      const paidInvoices = invoices.filter(inv => inv.status === 'Paid').length;
      const pendingInvoices = invoices.filter(inv => inv.status === 'Pending').length;
      const partialInvoices = invoices.filter(inv => inv.status === 'Partial').length;
      
      // Calculate overdue invoices
      const overdueInvoices = invoices.filter(inv => {
        if (inv.status === 'Paid') return false;
        const dueDate = new Date(inv.due_date);
        return dueDate < now;
      }).length;

      // Calculate revenue metrics
      const totalRevenue = invoices.reduce((sum, invoice) => sum + (invoice.total || 0), 0);
      const pendingAmount = invoices
        .filter(inv => inv.status === 'Pending' || inv.status === 'Partial')
        .reduce((sum, invoice) => sum + (invoice.total || 0), 0);
      const paidAmount = invoices
        .filter(inv => inv.status === 'Paid')
        .reduce((sum, invoice) => sum + (invoice.total || 0), 0);

      // Calculate monthly revenue comparison
      const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
      const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;

      const thisMonthRevenue = invoices
        .filter(inv => {
          const invDate = new Date(inv.created_at);
          return invDate.getMonth() === thisMonth && invDate.getFullYear() === thisYear;
        })
        .reduce((sum, invoice) => sum + (invoice.total || 0), 0);

      const lastMonthRevenue = invoices
        .filter(inv => {
          const invDate = new Date(inv.created_at);
          return invDate.getMonth() === lastMonth && invDate.getFullYear() === lastMonthYear;
        })
        .reduce((sum, invoice) => sum + (invoice.total || 0), 0);

      // Calculate average invoice value
      const avgInvoiceValue = invoices.length > 0 ? totalRevenue / invoices.length : 0;

      // Get top customers by total spent
      const customerSpending = {};
      invoices.forEach(invoice => {
        const customerKey = invoice.customer_name || invoice.customer_id || 'Unknown';
        customerSpending[customerKey] = (customerSpending[customerKey] || 0) + (invoice.total || 0);
      });
      
      const topCustomers = Object.entries(customerSpending)
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      // Get recent invoices
      const recentInvoices = invoices
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5)
        .map(inv => ({
          id: inv.id,
          customer_name: inv.customer_name || 'Unknown Customer',
          total: inv.total || 0,
          status: inv.status,
          created_at: inv.created_at
        }));

      // Get upcoming due dates
      const upcomingDueDates = invoices
        .filter(inv => inv.status !== 'Paid' && inv.due_date)
        .map(inv => ({
          ...inv,
          customer_name: inv.customer_name || 'Unknown Customer',
          due_date: new Date(inv.due_date),
          days_until_due: Math.ceil((new Date(inv.due_date) - now) / (1000 * 60 * 60 * 24))
        }))
        .sort((a, b) => a.due_date - b.due_date)
        .slice(0, 5);

      // Calculate service performance
      const serviceUsage = {};
      invoices.forEach(invoice => {
        try {
          const invoiceServices = typeof invoice.services === 'string' 
            ? JSON.parse(invoice.services) 
            : invoice.services || [];
          
          invoiceServices.forEach(service => {
            const serviceName = service.name || 'Unknown Service';
            if (!serviceUsage[serviceName]) {
              serviceUsage[serviceName] = { count: 0, revenue: 0 };
            }
            serviceUsage[serviceName].count++;
            serviceUsage[serviceName].revenue += (service.price || 0) * (service.quantity || 1);
          });
        } catch (error) {
          console.error('Error parsing invoice services:', error);
        }
      });

      const servicePerformance = Object.entries(serviceUsage)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setDashboardData({
        customers: customers.length,
        activeCustomers,
        newCustomersThisMonth,
        services: services.length,
        activeServices,
        serviceCategories,
        invoices: invoices.length,
        paidInvoices,
        pendingInvoices: pendingInvoices + partialInvoices,
        overdueInvoices,
        totalRevenue,
        pendingAmount,
        paidAmount,
        thisMonthRevenue,
        lastMonthRevenue,
        avgInvoiceValue,
        topCustomers,
        recentInvoices,
        upcomingDueDates,
        servicePerformance,
        whatsappStats: {
          totalMessagesSent: 0, // This would come from WhatsApp integration
          templatesUsed: 0, // This would come from template usage tracking
          lastMessageDate: null
        }
      });

      // Generate chart data
      generateChartData(invoices, services, customers);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const generateChartData = (invoices, services, customers) => {
    // Monthly revenue for last 6 months
    const monthlyRevenue = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const month = date.toLocaleString('default', { month: 'short' });
      const year = date.getFullYear();
      const monthNum = date.getMonth();
      
      const revenue = invoices
        .filter(inv => {
          const invDate = new Date(inv.created_at);
          return invDate.getMonth() === monthNum && invDate.getFullYear() === year;
        })
        .reduce((sum, invoice) => sum + invoice.total, 0);
      
      monthlyRevenue.push({
        name: month,
        revenue: revenue,
        invoices: invoices.filter(inv => {
          const invDate = new Date(inv.created_at);
          return invDate.getMonth() === monthNum && invDate.getFullYear() === year;
        }).length
      });
    }

    // Invoice status distribution
    const statusCounts = invoices.reduce((acc, invoice) => {
      acc[invoice.status] = (acc[invoice.status] || 0) + 1;
      return acc;
    }, {});

    const invoiceStatus = Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count,
      color: status === 'Paid' ? '#28a745' : status === 'Partial' ? '#ffc107' : '#dc3545'
    }));

    // Service categories
    const categoryRevenue = {};
    invoices.forEach(invoice => {
      const invoiceServices = (typeof invoice.services === 'string' 
        ? JSON.parse(invoice.services) 
        : invoice.services) || [];
      
      invoiceServices.forEach(service => {
        const category = service.category || 'Uncategorized';
        categoryRevenue[category] = (categoryRevenue[category] || 0) + (service.price * service.quantity);
      });
    });

    const serviceCategories = Object.entries(categoryRevenue).map(([category, revenue]) => ({
      name: category,
      revenue
    }));

    // Customer growth
    const customerGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const month = date.toLocaleString('default', { month: 'short' });
      const year = date.getFullYear();
      const monthNum = date.getMonth();
      
      const newCustomers = customers.filter(customer => {
        const custDate = new Date(customer.created_at);
        return custDate.getMonth() === monthNum && custDate.getFullYear() === year;
      }).length;
      
      customerGrowth.push({
        name: month,
        customers: newCustomers
      });
    }

    setChartData({
      monthlyRevenue,
      invoiceStatus,
      serviceCategories,
      customerGrowth
    });
  };

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }
  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h2 mb-0">Business Dashboard</h1>
        <div className="d-flex align-items-center">
          <small className="text-muted me-3">Last updated: {new Date().toLocaleString()}</small>
          <button className="btn btn-outline-primary btn-sm" onClick={loadDashboardData}>
            <i className="fas fa-sync-alt me-1"></i> Refresh
          </button>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="row g-3 mb-4">
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaUsers size={24} />} 
            title="Total Customers" 
            value={dashboardData.customers.toString()} 
            color="primary"
            subtitle={`${dashboardData.activeCustomers} Active • ${dashboardData.newCustomersThisMonth} New This Month`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaRupeeSign size={24} />} 
            title="Total Revenue" 
            value={formatCurrency(dashboardData.totalRevenue)} 
            color="success"
            subtitle={`Avg: ${formatCurrency(dashboardData.avgInvoiceValue)}`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileInvoice size={24} />} 
            title="Total Invoices" 
            value={dashboardData.invoices.toString()} 
            color="info"
            subtitle={`${dashboardData.paidInvoices} Paid • ${dashboardData.pendingInvoices} Pending`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaCogs size={24} />} 
            title="Services & Products" 
            value={dashboardData.services.toString()} 
            color="warning"
            subtitle={`${dashboardData.activeServices} Active • ${dashboardData.serviceCategories} Categories`}
          />
        </div>
      </div>

      {/* Revenue & Financial Overview */}
      <div className="row g-3 mb-4">
        <div className="col-xl-3 col-md-6">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaCheckCircle size={24} className="text-success" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0">Paid Amount</h6>
                  <h4 className="mb-0 text-success">{formatCurrency(dashboardData.paidAmount)}</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-md-6">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaClock size={24} className="text-warning" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0">Pending Amount</h6>
                  <h4 className="mb-0 text-warning">{formatCurrency(dashboardData.pendingAmount)}</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-md-6">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaExclamationTriangle size={24} className="text-danger" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0">Overdue Invoices</h6>
                  <h4 className="mb-0 text-danger">{dashboardData.overdueInvoices}</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-md-6">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaChartLine size={24} className="text-info" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0">This Month</h6>
                  <h4 className="mb-0 text-info">{formatCurrency(dashboardData.thisMonthRevenue)}</h4>
                  <small className="text-muted">
                    vs {formatCurrency(dashboardData.lastMonthRevenue)} last month
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Business Intelligence Charts */}
      <div className="row g-3 mb-4">
        <div className="col-xl-8">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Revenue Trends (Last 6 Months)</h5>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData.monthlyRevenue}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => [formatCurrency(value), 'Revenue']}
                    labelFormatter={(label) => `Month: ${label}`}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#8884d8" 
                    fillOpacity={1} 
                    fill="url(#colorRevenue)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Invoice Status</h5>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData.invoiceStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.invoiceStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Business Performance & Analytics */}
      <div className="row g-3 mb-4">
        <div className="col-xl-6">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Top Service Performance</h5>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={dashboardData.servicePerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip formatter={(value) => [formatCurrency(value), 'Revenue']} />
                  <Bar dataKey="revenue" fill="#28a745" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <div className="col-xl-6">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Customer Growth Trend</h5>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData.customerGrowth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="customers" 
                    stroke="#8884d8" 
                    strokeWidth={3}
                    dot={{ fill: '#8884d8', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Business Insights & Data Tables */}
      <div className="row g-3 mb-4">
        <div className="col-xl-4">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Top Customers</h5>
            </div>
            <div className="card-body">
              {dashboardData.topCustomers.length > 0 ? (
                <div className="list-group list-group-flush">
                  {dashboardData.topCustomers.map((customer, index) => (
                    <div key={index} className="list-group-item px-0 py-2">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-0">{customer.name}</h6>
                          <small className="text-muted">#{index + 1} customer</small>
                        </div>
                        <span className="badge bg-success">{formatCurrency(customer.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No customer data available</p>
              )}
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Recent Invoices</h5>
            </div>
            <div className="card-body">
              {dashboardData.recentInvoices.length > 0 ? (
                <div className="list-group list-group-flush">
                  {dashboardData.recentInvoices.map((invoice) => (
                    <div key={invoice.id} className="list-group-item px-0 py-2">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-0">#{invoice.id}</h6>
                          <small className="text-muted">{invoice.customer_name}</small>
                        </div>
                        <div className="text-end">
                          <div>{formatCurrency(invoice.total)}</div>
                          <span className={`badge bg-${
                            invoice.status === 'Paid' ? 'success' : 
                            invoice.status === 'Partial' ? 'warning' : 'danger'
                          }`}>
                            {invoice.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No recent invoices</p>
              )}
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">Upcoming Due Dates</h5>
            </div>
            <div className="card-body">
              {dashboardData.upcomingDueDates.length > 0 ? (
                <div className="list-group list-group-flush">
                  {dashboardData.upcomingDueDates.map((invoice) => (
                    <div key={invoice.id} className="list-group-item px-0 py-2">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-0">#{invoice.id}</h6>
                          <small className="text-muted">{invoice.customer_name}</small>
                        </div>
                        <div className="text-end">
                          <div>{formatCurrency(invoice.total)}</div>
                          <small className={`${
                            invoice.days_until_due < 0 ? 'text-danger' : 
                            invoice.days_until_due <= 7 ? 'text-warning' : 'text-muted'
                          }`}>
                            {invoice.days_until_due < 0 
                              ? `${Math.abs(invoice.days_until_due)} days overdue`
                              : `${invoice.days_until_due} days left`
                            }
                          </small>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No upcoming due dates</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & System Status */}
      <div className="row g-3">
        <div className="col-xl-12">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Payment Status Overview</h5>
            </div>
            <div className="card-body">
              <div className="row text-center mb-3">
                <div className="col-md-4">
                  <h3 className="text-success">{formatCurrency(dashboardData.paidAmount)}</h3>
                  <p className="mb-0 text-muted">Paid Amount</p>
                </div>
                <div className="col-md-4">
                  <h3 className="text-warning">{formatCurrency(dashboardData.pendingAmount)}</h3>
                  <p className="mb-0 text-muted">Pending Amount</p>
                </div>
                <div className="col-md-4">
                  <h3 className="text-info">{formatCurrency(dashboardData.totalRevenue)}</h3>
                  <p className="mb-0 text-muted">Total Revenue</p>
                </div>
              </div>
              <div className="progress" style={{ height: '25px' }}>
                <div 
                  className="progress-bar bg-success" 
                  role="progressbar" 
                  style={{ 
                    width: `${dashboardData.totalRevenue ? (dashboardData.paidAmount / dashboardData.totalRevenue) * 100 : 0}%` 
                  }}
                >
                  {dashboardData.totalRevenue ? Math.round((dashboardData.paidAmount / dashboardData.totalRevenue) * 100) : 0}% Paid
                </div>
                <div 
                  className="progress-bar bg-warning" 
                  role="progressbar" 
                  style={{ 
                    width: `${dashboardData.totalRevenue ? (dashboardData.pendingAmount / dashboardData.totalRevenue) * 100 : 0}%` 
                  }}
                >
                  {dashboardData.totalRevenue ? Math.round((dashboardData.pendingAmount / dashboardData.totalRevenue) * 100) : 0}% Pending
                </div>
              </div>
            </div>
          </div>
        </div>
       
      </div>
    </div>
  );
};

export default Dashboard;
