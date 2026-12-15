require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { recalculateCompanyIntent } = require('../services/intentScoringService');

const daysAgo = (n, hours = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hours, Math.floor(Math.random() * 59), 0, 0);
  return d;
};
const daysAhead = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(11, 0, 0, 0);
  return d;
};

async function seed() {
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Contact.deleteMany({}),
    Lead.deleteMany({}),
    Activity.deleteMany({}),
    Campaign.deleteMany({}),
    CampaignAccount.deleteMany({}),
    Task.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const [admin, manager, rep1, rep2, marketing] = await User.create([
    { firstName: 'Aarav', lastName: 'Mehta', email: 'admin@marketpulse.io', password: 'Admin@123', role: 'admin', title: 'Platform Admin', avatarColor: '#4f46e5' },
    { firstName: 'Priya', lastName: 'Nair', email: 'manager@marketpulse.io', password: 'Manager@123', role: 'sales_manager', title: 'Sales Manager', avatarColor: '#0f766e' },
    { firstName: 'Rohan', lastName: 'Kapoor', email: 'rep@marketpulse.io', password: 'Rep@123456', role: 'sales_rep', title: 'Account Executive', avatarColor: '#b45309' },
    { firstName: 'Neha', lastName: 'Sharma', email: 'rep2@marketpulse.io', password: 'Rep@123456', role: 'sales_rep', title: 'Account Executive', avatarColor: '#9d174d' },
    { firstName: 'Karan', lastName: 'Shah', email: 'marketing@marketpulse.io', password: 'Marketing@123', role: 'marketing_manager', title: 'Marketing Manager', avatarColor: '#7c3aed' },
  ]);

  const reps = [rep1, rep2];

  const companySeed = [
    ['Shree Ratnam Jewellers', 'https://shreeratnam.example.com', 'Jewellery', 'Mumbai, India', 480, 420000000, 'Large', 'Customer', 0],
    ['Kalyan Ornaments', 'https://kalyanornaments.example.com', 'Jewellery', 'Kochi, India', 320, 285000000, 'Large', 'Prospect', 0],
    ['Meenakari House', 'https://meenakari.example.com', 'Jewellery', 'Jaipur, India', 140, 96000000, 'Medium', 'Prospect', 1],
    ['Aurum Gold Traders', 'https://aurumgold.example.com', 'Jewellery', 'Ahmedabad, India', 95, 78000000, 'Medium', 'Prospect', 0],
    ['Diamond Crest Exports', 'https://diamondcrest.example.com', 'Jewellery', 'Surat, India', 260, 350000000, 'Large', 'Prospect', 1],
    ['Silverline Accessories', 'https://silverline.example.com', 'Jewellery', 'New Delhi, India', 40, 24000000, 'Small', 'Prospect', 0],
    ['Kundan Creations', 'https://kundancreations.example.com', 'Jewellery', 'Jaipur, India', 75, 42000000, 'Medium', 'Prospect', 1],
    ['Bluestone Retail Group', 'https://bluestonegroup.example.com', 'Retail', 'Bengaluru, India', 610, 720000000, 'Large', 'Prospect', 1],
    ['Tanishka Gems', 'https://tanishkagems.example.com', 'Jewellery', 'Hyderabad, India', 120, 88000000, 'Medium', 'Prospect', 0],
    ['Omkar Bullion', 'https://omkarbullion.example.com', 'Jewellery', 'Pune, India', 55, 51000000, 'Medium', 'Prospect', 1],
    ['Heritage Jewels Co.', 'https://heritagejewels.example.com', 'Jewellery', 'Chennai, India', 210, 175000000, 'Large', 'Customer', 0],
    ['Solitaire Studio', 'https://solitairesstudio.example.com', 'Jewellery', 'New Delhi, India', 22, 12000000, 'Small', 'Prospect', 1],
    ['Vaibhav Jewellers', 'https://vaibhavjewellers.example.com', 'Jewellery', 'Visakhapatnam, India', 88, 64000000, 'Medium', 'Prospect', 1],
    ['Regal Ornaments', 'https://regalornaments.example.com', 'Jewellery', 'Kolkata, India', 150, 112000000, 'Medium', 'Inactive', 0],
    ['Nexa Retail Tech', 'https://nexaretail.example.com', 'Retail', 'Bengaluru, India', 300, 240000000, 'Large', 'Prospect', 1],
    ['Fabrix Textiles', 'https://fabrix.example.com', 'Manufacturing', 'Surat, India', 500, 390000000, 'Large', 'Prospect', 0],
  ];

  const companies = await Company.create(
    companySeed.map(([name, website, industry, location, employeeCount, annualRevenue, size, status, owner], i) => ({
      name,
      website,
      industry,
      location,
      employeeCount,
      annualRevenue,
      size,
      status,
      assignedTo: reps[owner]._id,
      description: `${name} is a ${size.toLowerCase()} ${industry.toLowerCase()} business based in ${location}. Evaluating the MarketPulse ERP suite for inventory, GST billing and retail operations.`,
      createdAt: daysAgo(180 - i * 6),
    }))
  );

  const contactSeed = [
    ['Ananya', 'Iyer', 'ananya.iyer@shreeratnam.example.com', 'Head of Operations', 0],
    ['Vikram', 'Desai', 'vikram.desai@shreeratnam.example.com', 'IT Director', 0],
    ['Rahul', 'Menon', 'rahul.menon@kalyanornaments.example.com', 'Managing Director', 1],
    ['Sneha', 'Kulkarni', 'sneha.k@kalyanornaments.example.com', 'Finance Head', 1],
    ['Aditya', 'Chopra', 'aditya@meenakari.example.com', 'Retail Head', 2],
    ['Isha', 'Bansal', 'isha@meenakari.example.com', 'Purchase Manager', 2],
    ['Manish', 'Patel', 'manish@aurumgold.example.com', 'Director', 3],
    ['Kavita', 'Rao', 'kavita@diamondcrest.example.com', 'COO', 4],
    ['Nikhil', 'Shetty', 'nikhil@diamondcrest.example.com', 'IT Manager', 4],
    ['Pooja', 'Sinha', 'pooja@silverline.example.com', 'Founder', 5],
    ['Deepak', 'Joshi', 'deepak@kundancreations.example.com', 'Operations Head', 6],
    ['Meera', 'Krishnan', 'meera@bluestonegroup.example.com', 'VP Retail', 7],
    ['Farhan', 'Ali', 'farhan@tanishkagems.example.com', 'Director', 8],
    ['Swapna', 'Reddy', 'swapna@omkarbullion.example.com', 'Finance Manager', 9],
    ['Ganesh', 'Pillai', 'ganesh@heritagejewels.example.com', 'CEO', 10],
    ['Ritika', 'Malhotra', 'ritika@solitairestudio.example.com', 'Owner', 11],
    ['Suresh', 'Babu', 'suresh@vaibhavjewellers.example.com', 'MD', 12],
    ['Aparna', 'Ghosh', 'aparna@regalornaments.example.com', 'Director', 13],
    ['Tarun', 'Verma', 'tarun@nexaretail.example.com', 'CTO', 14],
    ['Rekha', 'Shah', 'rekha@fabrix.example.com', 'Plant Head', 15],
  ];

  const contacts = await Contact.create(
    contactSeed.map(([firstName, lastName, email, designation, companyIndex], i) => ({
      firstName,
      lastName,
      email,
      phone: `+91 9${String(800000000 + i * 137).slice(0, 9)}`,
      designation,
      company: companies[companyIndex]._id,
      createdAt: daysAgo(150 - i * 3),
    }))
  );

  const leadSeed = [
    ['ERP rollout for 42 retail stores', 0, 0, 0, 'Referral', 'Converted', 4200000, 12],
    ['GST billing and inventory integration', 1, 2, 0, 'Website', 'Negotiation', 2800000, 8],
    ['Multi-store inventory pilot', 2, 4, 1, 'Campaign', 'Proposal', 1650000, 5],
    ['Bullion accounting module', 3, 6, 0, 'Event', 'Qualified', 1200000, 9],
    ['Export compliance add-on', 4, 7, 1, 'Website', 'Contacted', 2600000, 3],
    ['Retail POS upgrade', 5, 9, 0, 'Cold Call', 'New', 650000, 15],
    ['Kundan inventory digitisation', 6, 10, 1, 'Website', 'Qualified', 980000, 7],
    ['Enterprise ERP transformation', 7, 11, 1, 'Campaign', 'Negotiation', 7500000, 22],
    ['Chain store analytics pack', 8, 12, 0, 'Website', 'Proposal', 1450000, 6],
    ['Bullion trading integration', 9, 13, 1, 'Referral', 'Converted', 1900000, 30],
    ['Warehouse module expansion', 10, 14, 0, 'Referral', 'Converted', 3300000, 45],
    ['Starter plan for studio', 11, 15, 1, 'Website', 'Lost', 320000, 20],
    ['Franchise billing setup', 12, 16, 1, 'Campaign', 'Contacted', 870000, 2],
    ['Legacy ERP replacement', 13, 17, 0, 'Event', 'Lost', 2100000, 60],
    ['Retail analytics for 120 stores', 14, 18, 1, 'Email', 'Proposal', 3800000, 11],
    ['Inventory forecasting module', 15, 19, 0, 'Cold Call', 'New', 1600000, 4],
    ['Diamond grading traceability', 4, 8, 1, 'Website', 'New', 2750000, 1],
    ['Jewellery e-commerce integration', 2, 5, 1, 'Website', 'Contacted', 720000, 14],
    ['Loyalty programme module', 7, 11, 1, 'Campaign', 'Qualified', 1100000, 18],
    ['Annual maintenance renewal', 0, 1, 0, 'Other', 'Converted', 540000, 25],
    ['Silver catalogue sync', 5, 9, 0, 'Website', 'Qualified', 410000, 9],
    ['Head office consolidation', 10, 14, 0, 'Referral', 'Negotiation', 2450000, 13],
    ['GST e-invoicing rollout', 8, 12, 0, 'Campaign', 'Contacted', 930000, 16],
    ['Barcode and tagging project', 13, 17, 1, 'Website', 'New', 380000, 6],
  ];

  const leads = await Lead.create(
    leadSeed.map(([title, companyIndex, contactIndex, ownerIndex, source, status, dealValue, age]) => ({
      title,
      company: companies[companyIndex]._id,
      contact: contacts[contactIndex]._id,
      assignedTo: reps[ownerIndex]._id,
      source,
      status,
      dealValue,
      followUpDate: status === 'Converted' || status === 'Lost' ? null : daysAhead((age % 9) - 2),
      notes: [{ text: `Initial discovery call completed. ${status} stage as of last review.`, author: manager._id }],
      createdBy: manager._id,
      createdAt: daysAgo(age),
      updatedAt: daysAgo(Math.max(0, age - 4)),
    }))
  );

  // Activity plans per company index -> intent profiles
  const events = {
    0: ['homepage_visit', 'product_page_visit', 'pricing_page_visit', 'brochure_download', 'contact_form_submission'],
    1: ['homepage_visit', 'product_page_visit', 'pricing_page_visit', 'brochure_download'],
    2: ['homepage_visit', 'product_page_visit', 'brochure_download'],
    3: ['homepage_visit', 'product_page_visit'],
    4: ['homepage_visit', 'product_page_visit', 'pricing_page_visit', 'contact_form_submission'],
    5: ['homepage_visit'],
    6: ['homepage_visit', 'product_page_visit', 'pricing_page_visit'],
    7: ['homepage_visit', 'product_page_visit', 'pricing_page_visit', 'brochure_download', 'contact_form_submission'],
    8: ['homepage_visit', 'product_page_visit'],
    9: ['homepage_visit', 'product_page_visit', 'brochure_download'],
    10: ['homepage_visit', 'product_page_visit', 'pricing_page_visit', 'contact_form_submission'],
    11: ['homepage_visit'],
    12: ['homepage_visit', 'product_page_visit', 'brochure_download'],
    13: [],
    14: ['homepage_visit', 'product_page_visit', 'pricing_page_visit'],
    15: ['homepage_visit', 'product_page_visit'],
  };
  const weights = {
    homepage_visit: 5,
    product_page_visit: 10,
    pricing_page_visit: 20,
    brochure_download: 15,
    contact_form_submission: 30,
    repeat_visit: 10,
  };
  const pages = {
    homepage_visit: '/',
    product_page_visit: '/product',
    pricing_page_visit: '/pricing',
    brochure_download: '/brochure/jewellery-erp.pdf',
    contact_form_submission: '/contact',
    repeat_visit: '/',
  };

  const activityDocs = [];
  companies.forEach((company, index) => {
    const plan = events[index] || [];
    plan.forEach((eventType, j) => {
      const occurredAt = daysAgo(20 - j * 2, 9 + j);
      activityDocs.push({
        company: company._id,
        visitorId: `seed-visitor-${index}`,
        sessionId: `seed-session-${index}-${j}`,
        eventType,
        page: pages[eventType],
        score: weights[eventType],
        metadata: { source: 'seed', device: 'desktop' },
        occurredAt,
        dedupeKey: `seed:${company._id}:${eventType}:${j}:${index}`,
      });
    });
  });
  await Activity.insertMany(activityDocs);

  for (const company of companies) {
    await recalculateCompanyIntent(company._id);
  }

  const campaigns = await Campaign.create([
    {
      name: 'Jewellery ERP - India Q3 Push',
      description: 'Target medium and large jewellery manufacturers in India with a proven buying signal.',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      minIntentScore: 60,
      targetSize: ['Medium', 'Large'],
      startDate: daysAgo(45),
      endDate: daysAhead(15),
      status: 'Active',
      createdBy: marketing._id,
    },
    {
      name: 'Enterprise Retail Expansion',
      description: 'Account-based programme for large retail groups evaluating ERP consolidation.',
      targetIndustry: 'Retail',
      targetLocation: 'India',
      minIntentScore: 40,
      targetSize: ['Large'],
      startDate: daysAgo(20),
      endDate: daysAhead(40),
      status: 'Active',
      createdBy: marketing._id,
    },
    {
      name: 'Brochure Follow-up Sequence',
      description: 'Nurture accounts that downloaded the ERP brochure in the last quarter.',
      targetIndustry: 'Jewellery',
      targetLocation: '',
      minIntentScore: 30,
      targetSize: ['Small', 'Medium'],
      startDate: daysAgo(90),
      endDate: daysAgo(30),
      status: 'Completed',
      createdBy: marketing._id,
    },
  ]);

  const highIntent = companies.filter((c) => c.intentScore >= 60);
  const campaignAccounts = [];
  highIntent.slice(0, 7).forEach((company, i) => {
    campaignAccounts.push({
      campaign: campaigns[0]._id,
      company: company._id,
      status: i < 2 ? 'Enquiry' : 'Engaged',
      enquiries: i < 2 ? 1 : 0,
      convertedLeads: 0,
    });
  });
  companies
    .filter((c) => c.industry === 'Retail')
    .forEach((company) => {
      campaignAccounts.push({ campaign: campaigns[1]._id, company: company._id, status: 'Targeted', enquiries: 0, convertedLeads: 0 });
    });
  companies.slice(5, 11).forEach((company) => {
    campaignAccounts.push({ campaign: campaigns[2]._id, company: company._id, status: 'Converted', enquiries: 1, convertedLeads: 1 });
  });
  await CampaignAccount.create(campaignAccounts);
  await CampaignAccount.updateOne(
    { campaign: campaigns[0]._id, company: companies[0]._id },
    { status: 'Converted', convertedLeads: 1, enquiries: 1 }
  );

  await Task.create([
    { title: 'Send ERP proposal to Kalyan Ornaments', description: 'Include GST billing and store rollout timeline.', assignedTo: rep1._id, company: companies[1]._id, lead: leads[1]._id, dueDate: daysAhead(1), priority: 'High', status: 'In Progress', createdBy: manager._id },
    { title: 'Follow up on Meenakari pilot scope', assignedTo: rep2._id, company: companies[2]._id, lead: leads[2]._id, dueDate: daysAhead(3), priority: 'Medium', status: 'Pending', createdBy: manager._id },
    { title: 'Schedule demo for Diamond Crest', assignedTo: rep2._id, company: companies[4]._id, lead: leads[4]._id, dueDate: daysAhead(2), priority: 'High', status: 'Pending', createdBy: manager._id },
    { title: 'Collect GST requirements from Aurum', assignedTo: rep1._id, company: companies[3]._id, lead: leads[3]._id, dueDate: daysAgo(2), priority: 'High', status: 'Pending', createdBy: manager._id },
    { title: 'Renewal call with Shree Ratnam', assignedTo: rep1._id, company: companies[0]._id, lead: leads[0]._id, dueDate: daysAgo(4), priority: 'Medium', status: 'Completed', createdBy: manager._id },
    { title: 'Qualify Bluestone enterprise deal', assignedTo: rep2._id, company: companies[7]._id, lead: leads[7]._id, dueDate: daysAhead(5), priority: 'High', status: 'In Progress', createdBy: manager._id },
    { title: 'Update campaign target list', assignedTo: marketing._id, dueDate: daysAhead(4), priority: 'Medium', status: 'Pending', createdBy: marketing._id },
    { title: 'Quarterly pipeline review deck', assignedTo: manager._id, dueDate: daysAhead(6), priority: 'Low', status: 'Pending', createdBy: admin._id },
    { title: 'Send brochure to Solitaire Studio', assignedTo: rep2._id, company: companies[11]._id, dueDate: daysAgo(1), priority: 'Low', status: 'Pending', createdBy: rep2._id },
    { title: 'Validate ERP data migration plan', assignedTo: rep1._id, company: companies[10]._id, dueDate: daysAhead(8), priority: 'Medium', status: 'Pending', createdBy: manager._id },
  ]);

  await Notification.create([
    { user: rep1._id, type: 'lead_assigned', title: 'New lead assigned', message: 'GST billing and inventory integration was assigned to you.', link: '/leads', read: false },
    { user: rep1._id, type: 'task_due', title: 'Task overdue', message: 'Collect GST requirements from Aurum is overdue.', link: '/tasks', read: false },
    { user: rep2._id, type: 'high_intent', title: 'High-intent company detected', message: 'Bluestone Retail Group reached an intent score of 85.', link: `/companies/${companies[7]._id}`, read: false },
    { user: manager._id, type: 'campaign_target', title: 'Campaign target reached', message: 'Jewellery ERP - India Q3 Push reached 7 targeted accounts.', link: '/campaigns', read: true },
    { user: admin._id, type: 'system', title: 'Welcome to MarketPulse', message: 'Demo data is loaded. Explore companies, leads and analytics.', link: '/dashboard', read: false },
  ]);

  const counts = {
    users: await User.countDocuments(),
    companies: await Company.countDocuments(),
    contacts: await Contact.countDocuments(),
    leads: await Lead.countDocuments(),
    activities: await Activity.countDocuments(),
    campaigns: await Campaign.countDocuments(),
    tasks: await Task.countDocuments(),
  };
  console.log('[seed] Demo data loaded', counts);
  return counts;
}

if (require.main === module) {
  (async () => {
    await connectDB();
    await seed();
    await mongoose.connection.close();
    process.exit(0);
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = seed;
