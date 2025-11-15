"use client";

import Section from "@/components/Section";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-purple-500/20 rounded-full blur-3xl -top-48 -left-48 animate-float" />
          <div className="absolute w-96 h-96 bg-pink-500/20 rounded-full blur-3xl top-1/2 -right-48 animate-float" style={{ animationDelay: '2s' }} />
          <div className="absolute w-96 h-96 bg-blue-500/20 rounded-full blur-3xl -bottom-48 left-1/2 animate-float" style={{ animationDelay: '4s' }} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <div className={`transition-all duration-1000 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h1 className="text-6xl md:text-8xl font-bold mb-6 gradient-text animate-glow">
              AVLON
            </h1>
            <p className="text-2xl md:text-4xl font-semibold mb-8 text-gray-200">
              Confidential Cross-Chain P2P Exchange
            </p>
            <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-4xl mx-auto">
              A privacy-preserving, non-custodial exchange enabling secure, cross-chain peer-to-peer trading with confidential identities
            </p>
            
            {/* Tech badges */}
            <div className="flex flex-wrap justify-center gap-4 mb-12">
              {['Solana', 'Arcium MPC', 'Anchor', 'TypeScript', 'Rust'].map((tech) => (
                <span 
                  key={tech}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600/30 to-pink-600/30 border border-purple-500/50 rounded-full text-sm font-semibold backdrop-blur-sm hover:scale-105 transition-transform"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <a 
                href="#overview"
                className="group px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full font-bold text-lg hover:from-purple-700 hover:to-pink-700 transition-all hover:scale-105 shadow-lg hover:shadow-purple-500/50"
              >
                Explore the Protocol
                <span className="inline-block ml-2 group-hover:translate-x-1 transition-transform">→</span>
              </a>
              <a 
                href="https://github.com/Rahul-Prasad-07/confidential-cross-chain-exchange"
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-4 border-2 border-purple-500 rounded-full font-bold text-lg hover:bg-purple-500/10 transition-all hover:scale-105"
              >
                View on GitHub
              </a>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-purple-400" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
            <path d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
          </svg>
        </div>
      </section>

      {/* Video Section */}
      <Section
        id="video"
        title="Introduction to Avlon"
        subtitle="Watch how Avlon revolutionizes cross-chain privacy trading"
        darkBg
      >
        <div className="max-w-5xl mx-auto">
          <div className="gradient-border animate-glow">
            <div className="p-4">
              <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-900">
                <iframe
                  width="100%"
                  height="100%"
                  src="https://www.youtube.com/embed/HJZqu5C_3zY"
                  title="Avlon Introduction"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0"
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Overview Section */}
      <Section
        id="overview"
        title="What is Avlon?"
        subtitle="The first hybrid-privacy P2P exchange balancing confidentiality with compliance"
      >
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: "🔐",
              title: "Confidential Identities",
              description: "MPC-based verification protects user identities while maintaining trustless trading"
            },
            {
              icon: "🔒",
              title: "Escrow Protection",
              description: "Non-custodial asset custody with atomic swap guarantees eliminates counterparty risk"
            },
            {
              icon: "🌉",
              title: "Cross-Chain Liquidity",
              description: "Seamless trading between EVM chains and Solana without bridges or wrapped tokens"
            },
            {
              icon: "⚡",
              title: "High Performance",
              description: "Built on Solana for instant trades with minimal fees and maximum throughput"
            },
            {
              icon: "🛡️",
              title: "Regulatory Ready",
              description: "Public trade amounts satisfy compliance while protecting participant identities"
            },
            {
              icon: "🎯",
              title: "Trustless Trading",
              description: "Smart contract escrow ensures atomic swaps without centralized intermediaries"
            }
          ].map((feature, index) => (
            <div 
              key={index}
              className="gradient-border hover:scale-105 transition-transform duration-300"
            >
              <div className="p-8 h-full">
                <div className="text-5xl mb-4">{feature.icon}</div>
                <h3 className="text-2xl font-bold mb-3 text-purple-300">{feature.title}</h3>
                <p className="text-gray-300">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* The Problem */}
      <Section
        id="problem"
        title="The Problem We Solve"
        subtitle="Traditional cross-chain trading faces critical challenges"
        darkBg
      >
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {[
            {
              title: "Identity Exposure",
              description: "KYC/AML requirements force users to reveal identities, creating privacy risks and centralization points"
            },
            {
              title: "Counterparty Risk",
              description: "P2P trading requires trusting unknown participants with large amounts of capital"
            },
            {
              title: "Liquidity Fragmentation",
              description: "Assets locked in isolated blockchain networks with limited cross-chain access"
            },
            {
              title: "High Fees & Complexity",
              description: "Cross-chain bridges and AMMs introduce significant fees and technical barriers"
            }
          ].map((problem, index) => (
            <div 
              key={index}
              className="p-6 bg-red-950/20 border border-red-500/30 rounded-xl hover:border-red-500/50 transition-colors"
            >
              <h3 className="text-xl font-bold mb-3 text-red-300">❌ {problem.title}</h3>
              <p className="text-gray-300">{problem.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <div className="inline-block px-8 py-4 bg-gradient-to-r from-red-950/50 to-purple-950/50 border border-purple-500/50 rounded-xl">
            <p className="text-2xl font-bold mb-2">
              <span className="text-red-400">Traditional Exchange:</span> Identity Revealed → Trust Required → Assets at Risk
            </p>
            <p className="text-2xl font-bold">
              <span className="text-green-400">Avlon Exchange:</span> Identity Private → MPC Verified → Escrow Protected
            </p>
          </div>
        </div>
      </Section>

      {/* Architecture */}
      <Section
        id="architecture"
        title="Architecture"
        subtitle="Powered by Arcium MPC and Solana's high-performance blockchain"
      >
        <div className="max-w-6xl mx-auto">
          <div className="gradient-border mb-12">
            <div className="p-4 bg-slate-900">
              <Image
                src="https://github.com/user-attachments/assets/f4360f4b-0287-4f74-91fc-a4ddcb01e366"
                alt="Avlon Architecture Diagram"
                width={2386}
                height={1686}
                className="w-full h-auto rounded-lg"
                priority
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="gradient-border">
              <div className="p-8">
                <h3 className="text-2xl font-bold mb-6 text-purple-300">Technology Stack</h3>
                <ul className="space-y-3">
                  {[
                    "Blockchain: Solana (Anchor Framework)",
                    "Privacy: Arcium MPC (Multi-Party Computation)",
                    "Encryption: x25519 + RescueCipher",
                    "Cross-Chain: Wormhole, Allbridge, LayerZero",
                    "Frontend: Next.js + TypeScript",
                    "Testing: Comprehensive test suite (9/9 passing)"
                  ].map((tech, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-purple-400 mr-3">▹</span>
                      <span className="text-gray-300">{tech}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="gradient-border">
              <div className="p-8">
                <h3 className="text-2xl font-bold mb-6 text-pink-300">Privacy Model</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-green-950/30 border border-green-500/30 rounded-lg">
                    <h4 className="font-bold text-green-300 mb-2">✅ What Stays Private</h4>
                    <ul className="space-y-1 text-sm text-gray-300">
                      <li>• Real identities (SHA256 hashed + x25519 encrypted)</li>
                      <li>• Identity verification (MPC proves legitimacy)</li>
                      <li>• Authentication flow (zero-knowledge proofs)</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-blue-950/30 border border-blue-500/30 rounded-lg">
                    <h4 className="font-bold text-blue-300 mb-2">📢 What Remains Public</h4>
                    <ul className="space-y-1 text-sm text-gray-300">
                      <li>• Trade amounts (regulatory compliance)</li>
                      <li>• Trade metadata (offer IDs, deadlines)</li>
                      <li>• Asset movements (blockchain transparency)</li>
                      <li>• Escrow balances (audit trail)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Development Journey */}
      <Section
        id="journey"
        title="Development Journey"
        subtitle="Our evolution from basic cross-chain swaps to confidential trading"
        darkBg
      >
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-8 top-0 bottom-0 w-1 bg-gradient-to-b from-purple-600 via-pink-600 to-blue-600" />

            {[
              {
                phase: "Phase 1: Foundation",
                period: "EVM ↔ Solana Bridge",
                status: "completed",
                achievements: [
                  "Built EVM-Solana bridge infrastructure",
                  "Implemented basic token swaps",
                  "Developed AMM bot for standalone chains",
                  "Established cross-chain communication protocols"
                ]
              },
              {
                phase: "Phase 2: P2P Trading",
                period: "Non-Confidential Exchange",
                status: "completed",
                achievements: [
                  "Created offer-based trading system",
                  "Implemented escrow mechanisms",
                  "Added cross-chain offer support",
                  "Built basic frontend interface"
                ]
              },
              {
                phase: "Phase 3: Confidential Trading",
                period: "Current Phase",
                status: "current",
                achievements: [
                  "Integrated Arcium MPC for identity verification",
                  "Implemented hybrid privacy model",
                  "Added escrow-protected asset transfers",
                  "Achieved 9/9 test coverage with full swap validation"
                ]
              },
              {
                phase: "Phase 4: Full Privacy",
                period: "Future with C-SPL",
                status: "future",
                achievements: [
                  "Integrate Confidential SPL tokens",
                  "Hide trade amounts with zero-knowledge proofs",
                  "Encrypt all trade metadata",
                  "Achieve true confidential exchange"
                ]
              }
            ].map((phase, index) => (
              <div key={index} className="relative pl-20 pb-12">
                {/* Timeline dot */}
                <div className={`absolute left-6 w-5 h-5 rounded-full border-4 ${
                  phase.status === 'completed' ? 'bg-green-500 border-green-300' :
                  phase.status === 'current' ? 'bg-purple-500 border-purple-300 animate-pulse' :
                  'bg-gray-600 border-gray-400'
                }`} />

                <div className={`gradient-border ${phase.status === 'current' ? 'animate-glow' : ''}`}>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-2xl font-bold text-purple-300">{phase.phase}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        phase.status === 'completed' ? 'bg-green-500/20 text-green-300' :
                        phase.status === 'current' ? 'bg-purple-500/20 text-purple-300' :
                        'bg-gray-500/20 text-gray-300'
                      }`}>
                        {phase.status === 'completed' ? '✓ Completed' :
                         phase.status === 'current' ? '⚡ In Progress' :
                         '🔮 Planned'}
                      </span>
                    </div>
                    <p className="text-lg text-gray-300 mb-4">{phase.period}</p>
                    <ul className="space-y-2">
                      {phase.achievements.map((achievement, i) => (
                        <li key={i} className="flex items-start text-gray-300">
                          <span className="text-purple-400 mr-2">
                            {phase.status === 'completed' ? '✓' : phase.status === 'current' ? '▹' : '○'}
                          </span>
                          <span>{achievement}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Roadmap */}
      <Section
        id="roadmap"
        title="Roadmap"
        subtitle="Our vision for the future of confidential cross-chain DeFi"
      >
        <div className="max-w-6xl mx-auto mb-12">
          <div className="gradient-border">
            <div className="p-4 bg-slate-900">
              <Image
                src="https://github.com/user-attachments/assets/25b07c3c-81c9-4176-80d9-5b1591e9566f"
                alt="Avlon Roadmap"
                width={1610}
                height={622}
                className="w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              quarter: "Q4 2025",
              title: "Current Phase",
              items: [
                "✓ Confidential identity verification",
                "✓ Escrow-based asset transfers",
                "✓ Cross-chain offer creation",
                "⏳ AMM bot completion",
                "⏳ Frontend deployment"
              ],
              color: "purple"
            },
            {
              quarter: "Q1 2026",
              title: "Privacy Enhancement",
              items: [
                "C-SPL integration",
                "Zero-knowledge balance proofs",
                "Encrypted trade metadata",
                "Mobile application launch"
              ],
              color: "pink"
            },
            {
              quarter: "Q2 2026",
              title: "Ecosystem Expansion",
              items: [
                "Multi-chain support (BSC, Polygon)",
                "Institutional API",
                "Advanced trading features",
                "Security audit completion"
              ],
              color: "blue"
            },
            {
              quarter: "Q3 2026",
              title: "Enterprise Features",
              items: [
                "OTC trading desk",
                "Custom token support",
                "Analytics dashboard",
                "Regulatory compliance tools"
              ],
              color: "indigo"
            }
          ].map((quarter, index) => (
            <div key={index} className="gradient-border hover:scale-105 transition-transform">
              <div className="p-6 h-full">
                <div className={`inline-block px-4 py-2 bg-${quarter.color}-500/20 border border-${quarter.color}-500/50 rounded-full text-sm font-bold mb-4`}>
                  {quarter.quarter}
                </div>
                <h3 className="text-xl font-bold mb-4 text-purple-300">{quarter.title}</h3>
                <ul className="space-y-2">
                  {quarter.items.map((item, i) => (
                    <li key={i} className="text-sm text-gray-300 flex items-start">
                      <span className="mr-2">{item.startsWith('✓') || item.startsWith('⏳') ? '' : '▹'}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Value Proposition */}
      <Section
        id="value"
        title="Value Proposition"
        subtitle="Why Avlon matters for the Web3 ecosystem"
        darkBg
      >
        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <div className="gradient-border">
            <div className="p-8">
              <h3 className="text-2xl font-bold mb-6 gradient-text">For Users</h3>
              <div className="space-y-4">
                {[
                  { icon: "🕵️", title: "Privacy Protection", desc: "Trade without revealing identity" },
                  { icon: "🛡️", title: "Security", desc: "Escrow eliminates counterparty risk" },
                  { icon: "💰", title: "Cost Efficiency", desc: "Lower fees than CEXs" },
                  { icon: "🌍", title: "Accessibility", desc: "Cross-chain trading from any network" },
                  { icon: "⚡", title: "Speed", desc: "Instant trades on Solana" }
                ].map((item, index) => (
                  <div key={index} className="flex items-start">
                    <span className="text-3xl mr-4">{item.icon}</span>
                    <div>
                      <h4 className="font-bold text-purple-300">{item.title}</h4>
                      <p className="text-gray-300 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="gradient-border">
            <div className="p-8">
              <h3 className="text-2xl font-bold mb-6 gradient-text">For DeFi Ecosystem</h3>
              <div className="space-y-4">
                {[
                  { icon: "📊", title: "Increased Adoption", desc: "Privacy attracts mainstream users" },
                  { icon: "🔄", title: "Better Liquidity", desc: "Cross-chain access to fragmented pools" },
                  { icon: "🛡️", title: "Regulatory Compliance", desc: "Public amounts satisfy AML" },
                  { icon: "🏦", title: "Institutional Ready", desc: "Privacy with auditability" },
                  { icon: "🔗", title: "Interoperability", desc: "Unified liquidity across chains" }
                ].map((item, index) => (
                  <div key={index} className="flex items-start">
                    <span className="text-3xl mr-4">{item.icon}</span>
                    <div>
                      <h4 className="font-bold text-pink-300">{item.title}</h4>
                      <p className="text-gray-300 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center">
          <div className="inline-block gradient-border">
            <div className="p-8">
              <h3 className="text-3xl font-bold mb-4 gradient-text">Market Impact</h3>
              <div className="grid md:grid-cols-4 gap-6 text-center">
                {[
                  { label: "First Hybrid-Privacy P2P Exchange", value: "🏆" },
                  { label: "DeFi Innovation", value: "💡" },
                  { label: "Cross-Chain Liquidity", value: "🌐" },
                  { label: "Market Expansion", value: "📈" }
                ].map((stat, index) => (
                  <div key={index}>
                    <div className="text-4xl mb-2">{stat.value}</div>
                    <div className="text-sm text-gray-300">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Why Solana */}
      <Section
        id="solana"
        title="Why Solana?"
        subtitle="Avlon is built on Solana for unmatched performance and scalability"
      >
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[
            {
              title: "High Throughput",
              description: "65,000+ TPS enables instant trade execution without congestion",
              metric: "⚡ <1s finality"
            },
            {
              title: "Low Costs",
              description: "Sub-cent transaction fees make frequent trading economically viable",
              metric: "💰 ~$0.00025/tx"
            },
            {
              title: "Composability",
              description: "Anchor framework and rich DeFi ecosystem enable seamless integration",
              metric: "🔗 Native integration"
            },
            {
              title: "Arcium MPC",
              description: "Native MPC support on Solana enables confidential computation",
              metric: "🔐 Privacy-first"
            },
            {
              title: "Developer Experience",
              description: "Rust + Anchor provides type-safe, efficient smart contract development",
              metric: "🛠️ Modern tooling"
            },
            {
              title: "Growing Ecosystem",
              description: "Thriving DeFi ecosystem with cross-chain bridges and oracles",
              metric: "🌱 Expanding daily"
            }
          ].map((reason, index) => (
            <div key={index} className="gradient-border hover:scale-105 transition-transform">
              <div className="p-6 h-full">
                <h3 className="text-xl font-bold mb-3 text-purple-300">{reason.title}</h3>
                <p className="text-gray-300 mb-4 text-sm">{reason.description}</p>
                <div className="text-2xl font-bold gradient-text">{reason.metric}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* CTA Section */}
      <Section
        id="cta"
        title="Join the Privacy Revolution"
        subtitle="Be part of the future of confidential cross-chain DeFi"
        darkBg
      >
        <div className="max-w-4xl mx-auto text-center">
          <div className="gradient-border animate-glow">
            <div className="p-12">
              <p className="text-xl text-gray-300 mb-8">
                Avlon is building the infrastructure for private, secure, and compliant cross-chain trading. 
                Explore our code, contribute to the project, or reach out to learn more.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
                <a 
                  href="https://github.com/Rahul-Prasad-07/confidential-cross-chain-exchange"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full font-bold text-lg hover:from-purple-700 hover:to-pink-700 transition-all hover:scale-105 shadow-lg hover:shadow-purple-500/50"
                >
                  View on GitHub
                  <span className="inline-block ml-2 group-hover:translate-x-1 transition-transform">→</span>
                </a>
                <a 
                  href="https://github.com/Rahul-Prasad-07"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-8 py-4 border-2 border-purple-500 rounded-full font-bold text-lg hover:bg-purple-500/10 transition-all hover:scale-105"
                >
                  Contact Developer
                </a>
              </div>

              <div className="flex justify-center gap-8 text-sm text-gray-400">
                <div>
                  <span className="font-bold text-purple-300">9/9</span> Tests Passing
                </div>
                <div>
                  <span className="font-bold text-purple-300">100%</span> Test Coverage
                </div>
                <div>
                  <span className="font-bold text-purple-300">MIT</span> License
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-purple-500/30">
        <div className="max-w-7xl mx-auto text-center">
          <h3 className="text-3xl font-bold mb-4 gradient-text">AVLON</h3>
          <p className="text-gray-400 mb-6">
            Building the future of private, cross-chain DeFi
          </p>
          <p className="text-gray-500 text-sm">
            © 2025 Avlon | Confidential Cross-Chain P2P Exchange | Built with ❤️ on Solana
          </p>
        </div>
      </footer>
    </main>
  );
}
