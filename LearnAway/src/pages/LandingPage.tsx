import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  GlobeAltIcon,
  UsersIcon,
  DevicePhoneMobileIcon,
  ChartBarIcon,
  AcademicCapIcon,
  StarIcon,
  CheckCircleIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-lg border-b border-emerald-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <AcademicCapIcon className="h-10 w-10 text-emerald-600" />
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-emerald-400 to-green-500 rounded-full animate-pulse"></div>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-green-600 bg-clip-text text-transparent">
                LearnAway
              </span>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#features" className="text-gray-700 hover:text-emerald-600 transition-all duration-200 font-medium">Features</a>
              <a href="#testimonials" className="text-gray-700 hover:text-emerald-600 transition-all duration-200 font-medium">Success Stories</a>
              <a href="#about" className="text-gray-700 hover:text-emerald-600 transition-all duration-200 font-medium">About</a>
            </nav>
            <Button asChild className="shadow-lg hover:shadow-xl transition-all duration-300">
              <Link to="/login">
                Get Started Free
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-28">
        {/* Background decorations */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-10 w-64 h-64 bg-emerald-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
          <div className="absolute top-40 right-10 w-96 h-96 bg-green-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-2000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center space-x-2 bg-emerald-100 text-emerald-800 px-4 py-2 rounded-full text-sm font-medium">
                <StarIcon className="w-4 h-4" />
                <span>Trusted by 10,000+ students across Africa</span>
              </div>
              
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight">
                <span className="text-gray-900">Empowering</span>
                <span className="block bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-700 bg-clip-text text-transparent">
                  Rural Education
                </span>
                <span className="text-gray-900">in Africa</span>
              </h1>
              
              <p className="text-xl lg:text-2xl text-gray-700 leading-relaxed max-w-2xl">
                Bridge the digital divide with our innovative offline-first learning platform. 
                Quality education for every student, regardless of internet connectivity.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" asChild className="text-lg px-8 py-4 shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300">
                  <Link to="/login">
                    <PlayIcon className="w-5 h-5 mr-2" />
                    Start Learning Today
                  </Link>
                </Button>
                <Button variant="outline" size="lg" className="text-lg px-8 py-4 border-2 hover:shadow-lg">
                  Watch Demo
                </Button>
              </div>
              
              {/* Stats */}
              <div className="grid grid-cols-3 gap-8 pt-8">
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">
                    25,000+
                  </div>
                  <div className="text-gray-600 font-medium">Active Students</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">
                    1,200+
                  </div>
                  <div className="text-gray-600 font-medium">Quality Lessons</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">
                    24
                  </div>
                  <div className="text-gray-600 font-medium">Countries</div>
                </div>
              </div>
            </div>
            
            <div className="mt-12 lg:mt-0 relative">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-400 to-green-500 rounded-3xl blur-2xl group-hover:blur-3xl transition-all duration-500 opacity-30 group-hover:opacity-50"></div>
                <img
                  src="https://images.unsplash.com/photo-1509062522246-3755977927d7?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2084&q=80"
                  alt="African students learning with technology"
                  className="relative rounded-2xl shadow-2xl transform group-hover:scale-[1.02] transition-transform duration-500"
                />
                
                {/* Floating badges */}
                <Card className="absolute -bottom-6 -left-6 p-4 bg-white/95 backdrop-blur border-emerald-200 shadow-xl">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-semibold text-emerald-700">Works Offline</span>
                  </div>
                </Card>
                
                <Card className="absolute -top-4 -right-4 p-3 bg-white/95 backdrop-blur border-emerald-200 shadow-xl">
                  <div className="flex items-center space-x-2">
                    <CheckCircleIcon className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-semibold text-emerald-700">99% Uptime</span>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-6">
            <div className="inline-flex items-center space-x-2 bg-emerald-100 text-emerald-800 px-4 py-2 rounded-full text-sm font-medium">
              <CheckCircleIcon className="w-4 h-4" />
              <span>Designed for African Rural Communities</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900">
              Education Without
              <span className="block bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">
                Boundaries
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Revolutionary features that work in the most challenging environments, 
              ensuring every student has access to world-class education.
            </p>
          </div>
          
          <div className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <DevicePhoneMobileIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Offline-First Design</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Download complete lessons and work seamlessly without internet. 
                  Automatic sync when connection becomes available.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <BookOpenIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Interactive Learning</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Engaging multimedia content with quizzes, animations, and interactive 
                  elements designed for effective learning.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <ChartBarIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Smart Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Comprehensive progress tracking with detailed insights and 
                  personalized recommendations for every student.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <GlobeAltIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Multi-Language</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Currently supports English and French, with ongoing expansion 
                  to include local African languages.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <UsersIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Teacher Dashboard</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Powerful tools for educators to create content, monitor progress, 
                  and manage their virtual classrooms effectively.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border-emerald-100">
              <CardHeader className="space-y-4">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <AcademicCapIcon className="h-7 w-7 text-emerald-600" />
                </div>
                <CardTitle className="text-xl">Expert Content</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed">
                  Curriculum-aligned materials created by African education experts 
                  for culturally relevant and effective learning.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-24 bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-6 mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900">
              Success Stories from
              <span className="block bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent">
                Across Africa
              </span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="border-emerald-200 bg-white/80 backdrop-blur">
              <CardHeader>
                <div className="flex items-center space-x-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <CardTitle className="text-lg">"Transformed our rural school"</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  "LearnAway has revolutionized how we teach in our remote village. 
                  Students are now engaging with lessons even when the power goes out."
                </CardDescription>
                <div className="mt-4 flex items-center space-x-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <span className="text-emerald-700 font-semibold text-sm">AM</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Amina Mwangi</div>
                    <div className="text-sm text-gray-600">Head Teacher, Kenya</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-white/80 backdrop-blur">
              <CardHeader>
                <div className="flex items-center space-x-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <CardTitle className="text-lg">"My grades improved significantly"</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  "I can now study advanced mathematics and science even when our 
                  internet is down. The interactive lessons make learning fun!"
                </CardDescription>
                <div className="mt-4 flex items-center space-x-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <span className="text-emerald-700 font-semibold text-sm">KO</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Koffi Ouattara</div>
                    <div className="text-sm text-gray-600">Student, Côte d'Ivoire</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-white/80 backdrop-blur">
              <CardHeader>
                <div className="flex items-center space-x-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <CardTitle className="text-lg">"Game-changer for our region"</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  "LearnAway has bridged the education gap in our district. 
                  We've seen a 40% improvement in student performance."
                </CardDescription>
                <div className="mt-4 flex items-center space-x-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <span className="text-emerald-700 font-semibold text-sm">DN</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Dr. Naledi Sibanda</div>
                    <div className="text-sm text-gray-600">Education Director, Botswana</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700"></div>
        <div className="absolute inset-0 bg-black/10"></div>
        
        {/* Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="space-y-8">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
              Ready to Transform Education
              <span className="block">in Your Community?</span>
            </h2>
            <p className="text-xl md:text-2xl text-emerald-100 max-w-3xl mx-auto leading-relaxed">
              Join over 25,000 students and 1,200 teachers already using LearnAway 
              to build a brighter, more educated future across Africa.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" variant="secondary" asChild className="text-lg px-10 py-4 bg-white text-emerald-700 hover:bg-emerald-50 shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300">
                <Link to="/login">
                  Get Started Free Today
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-10 py-4 border-2 border-white text-white hover:bg-white hover:text-emerald-700 shadow-lg">
                Schedule a Demo
              </Button>
            </div>
            <div className="pt-8 flex justify-center items-center space-x-8 text-emerald-100">
              <div className="flex items-center space-x-2">
                <CheckCircleIcon className="w-5 h-5" />
                <span>100% Free to Start</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircleIcon className="w-5 h-5" />
                <span>Works Offline</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircleIcon className="w-5 h-5" />
                <span>24/7 Support</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <AcademicCapIcon className="h-10 w-10 text-emerald-400" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-emerald-400 to-green-400 rounded-full animate-pulse"></div>
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-green-400 bg-clip-text text-transparent">
                  LearnAway
                </span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                Empowering rural education across Africa with innovative offline-first 
                technology and world-class learning resources.
              </p>
              <div className="flex space-x-4">
                <div className="w-10 h-10 bg-gray-800 hover:bg-emerald-600 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-300">
                  <span className="text-white text-sm font-bold">f</span>
                </div>
                <div className="w-10 h-10 bg-gray-800 hover:bg-emerald-600 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-300">
                  <span className="text-white text-sm font-bold">t</span>
                </div>
                <div className="w-10 h-10 bg-gray-800 hover:bg-emerald-600 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-300">
                  <span className="text-white text-sm font-bold">in</span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-white font-bold text-lg mb-6">Platform</h3>
              <ul className="space-y-3">
                <li><a href="#features" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Features</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Pricing</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">API Documentation</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Mobile Apps</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-bold text-lg mb-6">Support</h3>
              <ul className="space-y-3">
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Help Center</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Community Forum</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Contact Us</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">System Status</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-bold text-lg mb-6">Company</h3>
              <ul className="space-y-3">
                <li><a href="#about" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">About Us</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Our Mission</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Careers</a></li>
                <li><a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Press Kit</a></li>
              </ul>
            </div>
          </div>
          
          <div className="mt-12 pt-8 border-t border-gray-800">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
              <p className="text-gray-400 text-center md:text-left">
                © 2025 LearnAway. All rights reserved. for African education.
              </p>
              <div className="flex space-x-6 text-sm">
                <a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Privacy Policy</a>
                <a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Terms of Service</a>
                <a href="#" className="text-gray-400 hover:text-emerald-400 transition-colors duration-200">Cookie Policy</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;