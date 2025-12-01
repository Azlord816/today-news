import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import AddArticle from "./AddArticle";

import MyLibrary from "./MyLibrary";

import ArticleView from "./ArticleView";

import EcommerceHub from "./EcommerceHub";

import AddProduct from "./AddProduct";

import CoursesHub from "./CoursesHub";

import CreateCourse from "./CreateCourse";

import JobsHub from "./JobsHub";

import PostJob from "./PostJob";

import CourseDetail from "./CourseDetail";

import JobDetail from "./JobDetail";

import DetailViews from "./DetailViews";

import LiveChat from "./LiveChat";

import PaymentSystem from "./PaymentSystem";

import EditUpdate from "./EditUpdate";

import PublicAccess from "./PublicAccess";

import UserProfile from "./UserProfile";

import EditProfile from "./EditProfile";

import BecomeSeller from "./BecomeSeller";

import AdminDashboard from "./AdminDashboard";

import EngagementFeatures from "./EngagementFeatures";

import SearchFilterFeatures from "./SearchFilterFeatures";

import EditProduct from "./EditProduct";

import StorageSystem from "./StorageSystem";

import MessagesCenter from "./MessagesCenter";

import EditCourse from "./EditCourse";

import PublicProfile from "./PublicProfile";

import EditArticle from "./EditArticle";

import AffiliateProgram from "./AffiliateProgram";

import AffiliateRegistration from "./AffiliateRegistration";

import InfluencerMatchmaking from "./InfluencerMatchmaking";

import PaymentDashboard from "./PaymentDashboard";

import OrderManagement from "./OrderManagement";

import SellerAffiliateManagement from "./SellerAffiliateManagement";

import SecurityDashboard from "./SecurityDashboard";

import ProductDetail from "./ProductDetail";

import AffiliateHub from "./AffiliateHub";

import AffiliateSystemDemo from "./AffiliateSystemDemo";

import AffiliateDashboard from "./AffiliateDashboard";

import AffiliateProgramBrowser from "./AffiliateProgramBrowser";

import AffiliateLinkManager from "./AffiliateLinkManager";

import SellerProgramCreator from "./SellerProgramCreator";

import AffiliatePayoutManagement from "./AffiliatePayoutManagement";

import AffiliateAnalyticsDashboard from "./AffiliateAnalyticsDashboard";

import AffiliateFraudDetection from "./AffiliateFraudDetection";

import AdminProgramApproval from "./AdminProgramApproval";

import SalesManagementDashboard from "./SalesManagementDashboard";

import EditJob from "./EditJob";

import EditAffiliateProgram from "./EditAffiliateProgram";

import ApplicantDetail from "./ApplicantDetail";

import SellerOrderManagement from "./SellerOrderManagement";

import FreelancerJobsDashboard from "./FreelancerJobsDashboard";

import TestingGuide from "./TestingGuide";

import UserGuide from "./UserGuide";

import InvestorPresentation from "./InvestorPresentation";

import RecommendationEngine from "./RecommendationEngine";

import AppArchitecture from "./AppArchitecture";

import ContentSharing from "./ContentSharing";

import TermsOfService from "./TermsOfService";

import PrivacyPolicy from "./PrivacyPolicy";

import RefundPolicy from "./RefundPolicy";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    AddArticle: AddArticle,
    
    MyLibrary: MyLibrary,
    
    ArticleView: ArticleView,
    
    EcommerceHub: EcommerceHub,
    
    AddProduct: AddProduct,
    
    CoursesHub: CoursesHub,
    
    CreateCourse: CreateCourse,
    
    JobsHub: JobsHub,
    
    PostJob: PostJob,
    
    CourseDetail: CourseDetail,
    
    JobDetail: JobDetail,
    
    DetailViews: DetailViews,
    
    LiveChat: LiveChat,
    
    PaymentSystem: PaymentSystem,
    
    EditUpdate: EditUpdate,
    
    PublicAccess: PublicAccess,
    
    UserProfile: UserProfile,
    
    EditProfile: EditProfile,
    
    BecomeSeller: BecomeSeller,
    
    AdminDashboard: AdminDashboard,
    
    EngagementFeatures: EngagementFeatures,
    
    SearchFilterFeatures: SearchFilterFeatures,
    
    EditProduct: EditProduct,
    
    StorageSystem: StorageSystem,
    
    MessagesCenter: MessagesCenter,
    
    EditCourse: EditCourse,
    
    PublicProfile: PublicProfile,
    
    EditArticle: EditArticle,
    
    AffiliateProgram: AffiliateProgram,
    
    AffiliateRegistration: AffiliateRegistration,
    
    InfluencerMatchmaking: InfluencerMatchmaking,
    
    PaymentDashboard: PaymentDashboard,
    
    OrderManagement: OrderManagement,
    
    SellerAffiliateManagement: SellerAffiliateManagement,
    
    SecurityDashboard: SecurityDashboard,
    
    ProductDetail: ProductDetail,
    
    AffiliateHub: AffiliateHub,
    
    AffiliateSystemDemo: AffiliateSystemDemo,
    
    AffiliateDashboard: AffiliateDashboard,
    
    AffiliateProgramBrowser: AffiliateProgramBrowser,
    
    AffiliateLinkManager: AffiliateLinkManager,
    
    SellerProgramCreator: SellerProgramCreator,
    
    AffiliatePayoutManagement: AffiliatePayoutManagement,
    
    AffiliateAnalyticsDashboard: AffiliateAnalyticsDashboard,
    
    AffiliateFraudDetection: AffiliateFraudDetection,
    
    AdminProgramApproval: AdminProgramApproval,
    
    SalesManagementDashboard: SalesManagementDashboard,
    
    EditJob: EditJob,
    
    EditAffiliateProgram: EditAffiliateProgram,
    
    ApplicantDetail: ApplicantDetail,
    
    SellerOrderManagement: SellerOrderManagement,
    
    FreelancerJobsDashboard: FreelancerJobsDashboard,
    
    TestingGuide: TestingGuide,
    
    UserGuide: UserGuide,
    
    InvestorPresentation: InvestorPresentation,
    
    RecommendationEngine: RecommendationEngine,
    
    AppArchitecture: AppArchitecture,
    
    ContentSharing: ContentSharing,
    
    TermsOfService: TermsOfService,
    
    PrivacyPolicy: PrivacyPolicy,
    
    RefundPolicy: RefundPolicy,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/AddArticle" element={<AddArticle />} />
                
                <Route path="/MyLibrary" element={<MyLibrary />} />
                
                <Route path="/ArticleView" element={<ArticleView />} />
                
                <Route path="/EcommerceHub" element={<EcommerceHub />} />
                
                <Route path="/AddProduct" element={<AddProduct />} />
                
                <Route path="/CoursesHub" element={<CoursesHub />} />
                
                <Route path="/CreateCourse" element={<CreateCourse />} />
                
                <Route path="/JobsHub" element={<JobsHub />} />
                
                <Route path="/PostJob" element={<PostJob />} />
                
                <Route path="/CourseDetail" element={<CourseDetail />} />
                
                <Route path="/JobDetail" element={<JobDetail />} />
                
                <Route path="/DetailViews" element={<DetailViews />} />
                
                <Route path="/LiveChat" element={<LiveChat />} />
                
                <Route path="/PaymentSystem" element={<PaymentSystem />} />
                
                <Route path="/EditUpdate" element={<EditUpdate />} />
                
                <Route path="/PublicAccess" element={<PublicAccess />} />
                
                <Route path="/UserProfile" element={<UserProfile />} />
                
                <Route path="/EditProfile" element={<EditProfile />} />
                
                <Route path="/BecomeSeller" element={<BecomeSeller />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/EngagementFeatures" element={<EngagementFeatures />} />
                
                <Route path="/SearchFilterFeatures" element={<SearchFilterFeatures />} />
                
                <Route path="/EditProduct" element={<EditProduct />} />
                
                <Route path="/StorageSystem" element={<StorageSystem />} />
                
                <Route path="/MessagesCenter" element={<MessagesCenter />} />
                
                <Route path="/EditCourse" element={<EditCourse />} />
                
                <Route path="/PublicProfile" element={<PublicProfile />} />
                
                <Route path="/EditArticle" element={<EditArticle />} />
                
                <Route path="/AffiliateProgram" element={<AffiliateProgram />} />
                
                <Route path="/AffiliateRegistration" element={<AffiliateRegistration />} />
                
                <Route path="/InfluencerMatchmaking" element={<InfluencerMatchmaking />} />
                
                <Route path="/PaymentDashboard" element={<PaymentDashboard />} />
                
                <Route path="/OrderManagement" element={<OrderManagement />} />
                
                <Route path="/SellerAffiliateManagement" element={<SellerAffiliateManagement />} />
                
                <Route path="/SecurityDashboard" element={<SecurityDashboard />} />
                
                <Route path="/ProductDetail" element={<ProductDetail />} />
                
                <Route path="/AffiliateHub" element={<AffiliateHub />} />
                
                <Route path="/AffiliateSystemDemo" element={<AffiliateSystemDemo />} />
                
                <Route path="/AffiliateDashboard" element={<AffiliateDashboard />} />
                
                <Route path="/AffiliateProgramBrowser" element={<AffiliateProgramBrowser />} />
                
                <Route path="/AffiliateLinkManager" element={<AffiliateLinkManager />} />
                
                <Route path="/SellerProgramCreator" element={<SellerProgramCreator />} />
                
                <Route path="/AffiliatePayoutManagement" element={<AffiliatePayoutManagement />} />
                
                <Route path="/AffiliateAnalyticsDashboard" element={<AffiliateAnalyticsDashboard />} />
                
                <Route path="/AffiliateFraudDetection" element={<AffiliateFraudDetection />} />
                
                <Route path="/AdminProgramApproval" element={<AdminProgramApproval />} />
                
                <Route path="/SalesManagementDashboard" element={<SalesManagementDashboard />} />
                
                <Route path="/EditJob" element={<EditJob />} />
                
                <Route path="/EditAffiliateProgram" element={<EditAffiliateProgram />} />
                
                <Route path="/ApplicantDetail" element={<ApplicantDetail />} />
                
                <Route path="/SellerOrderManagement" element={<SellerOrderManagement />} />
                
                <Route path="/FreelancerJobsDashboard" element={<FreelancerJobsDashboard />} />
                
                <Route path="/TestingGuide" element={<TestingGuide />} />
                
                <Route path="/UserGuide" element={<UserGuide />} />
                
                <Route path="/InvestorPresentation" element={<InvestorPresentation />} />
                
                <Route path="/RecommendationEngine" element={<RecommendationEngine />} />
                
                <Route path="/AppArchitecture" element={<AppArchitecture />} />
                
                <Route path="/ContentSharing" element={<ContentSharing />} />
                
                <Route path="/TermsOfService" element={<TermsOfService />} />
                
                <Route path="/PrivacyPolicy" element={<PrivacyPolicy />} />
                
                <Route path="/RefundPolicy" element={<RefundPolicy />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}