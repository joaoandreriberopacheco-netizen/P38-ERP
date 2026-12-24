import React, { useState, useEffect, Suspense } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { getCachedUserSession, isCachedUserSessionFresh, setCachedUserSession } from '@/lib/userSessionCache';

import { base44, p38 } from '@/api/base44Client';
import FontScaleInitializer from '@/components/accessibility/FontScaleInitializer';
import { buildMenuItems } from '@/components/config/usePermissoesResolvidas';
import { podeAcessarConfiguracoes } from '@/lib/perfilPermissoes';
import { WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import GlacialBottomNav from '@/components/navigation/GlacialBottomNav';
import MobileUserMenu from '@/components/layout/MobileUserMenu';
import { useCompactShell } from '@/hooks/use-breakpoint';
import { useForceLandscape } from '@/hooks/useForceLandscape';
import { useBottomNavScrollVisibility } from '@/hooks/useBottomNavScrollVisibility';
import { shouldHideBottomNavOnScroll } from '@/config/bottomNavScrollPolicy';
import { shouldOpenGlobalSearchFromKeyboard } from '@/lib/globalSearchShortcut';
import { shouldOpenDesktopSidebarFromKeyboard } from '@/lib/sidebarNavLetters';
import { armGlobalSearchOpenGuard, registerOpenSearchOverlaySync } from '@/lib/openGlobalSearch';
import FinanceiroAccessGuard from '@/components/guard/FinanceiroAccessGuard';
import { isFinanceiroProtectedPage } from '@/config/financeiroGate';
import { isSupabaseAuthEnabled } from '@/integrations/p38/providers';
import { cn } from '@/lib/utils';

const GlacialSidebar = React.lazy(() => import('@/components/navigation/GlacialSidebar'));
const PinSetupDialog = React.lazy(() => import('@/components/auth/PinSetupDialog'));
const MobileFunctionSelector = React.lazy(() => import('@/components/navigation/MobileFunctionSelector'));

/** Mobile: scroll interno na página (evita body + nested scroll). */
const MOBILE_FULL_VIEWPORT_PAGES = new Set([
  'Produtos',
  'ProdutosCatalogo4x3',
  'RelatorioMargem',
  'PrecoJustoDashboard',
  'RelatorioCatalogoEstoque',
  'CaixasAtivos',
  'TurnosFechados',
  'PDVCaixa',
  'PDVVendedor',
  'PDV',
  'TabelaPrecosConsulta',
  'Compras',
  'SugestoesCompra',
  'PedidosCompra',
  'VendasGestao',
  'FluxoCaixa',
]);

/** Desktop: catálogo/relatórios densos ocupam altura do viewport. */
const DESKTOP_FULL_HEIGHT_PAGES = new Set([
  'Produtos',
  'ProdutosCatalogo4x3',
  'RelatorioMargem',
  'PrecoJustoDashboard',
  'RelatorioCatalogoEstoque',
  'CaixasAtivos',
  'TurnosFechados',
  'PDVCaixa',
  'PDVVendedor',
  'PDV',
  'TabelaPrecosConsulta',
  'Compras',
  'SugestoesCompra',
  'PedidosCompra',
  'VendasGestao',
  'FluxoCaixa',
]);

/** Rotas PDV no mobile: mantêm GlacialBottomNav (atalho rápido em overlay continua fullscreen). */
const MOBILE_PDV_IN_SHELL_ROUTES = new Set(['PDV', 'PDVCaixa', 'PDVVendedor']);
/** Páginas pesadas onde expandir o menu não deve reflowar todo o conteúdo. */
const DESKTOP_OVERLAY_SIDEBAR_PAGES = new Set(['VendasGestao', 'Produtos', 'ProdutosCatalogo4x3']);

const LayoutOutlet = React.memo(function LayoutOutlet({ children }) {
  return children;
});

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const isMobile = useCompactShell();
  const forceLandscape = useForceLandscape();
  const cachedSession = getCachedUserSession();
  const [currentUser, setCurrentUser] = useState(cachedSession?.user ?? null);
  const [darkMode, setDarkMode] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [isLoadingUser, setIsLoadingUser] = useState(() => !isCachedUserSessionFresh());
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [perfilDeAcesso, setPerfilDeAcesso] = useState(cachedSession?.perfilDeAcesso ?? null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [showMobileUserMenu, setShowMobileUserMenu] = useState(false);
  const [showDesktopUserPanel, setShowDesktopUserPanel] = useState(false);
  const [SearchOverlayComponent, setSearchOverlayComponent] = useState(null);

  useEffect(() => {
    if (!searchOverlayOpen || SearchOverlayComponent) return undefined;
    let cancelled = false;
    import('@/components/navigation/GlobalSearchOverlay').then((mod) => {
      if (!cancelled) setSearchOverlayComponent(() => mod.default);
    });
    return () => {
      cancelled = true;
    };
  }, [searchOverlayOpen, SearchOverlayComponent]);

  const fullscreenPages = ['PDV', 'PDVVendedor', 'PDVCaixa', 'AutoAtendimento', 'PedidoCompraDetalhe', 'AnexoCompartilhado'];
  const routePage = location.pathname.split('/').filter(Boolean)[0] || '';
  /** Mobile: PDV dentro do shell (bottom nav fixo); atalho lateral navega para a rota em vez de overlay. */
  const isMobilePdvInShell = isMobile && MOBILE_PDV_IN_SHELL_ROUTES.has(routePage);
  const isFullscreen =
    !isMobilePdvInShell &&
    fullscreenPages.some((page) => location.pathname.includes(page));
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const useDesktopOverlaySidebar = !isMobile && DESKTOP_OVERLAY_SIDEBAR_PAGES.has(currentPageName);
  const usesFullViewportShell = isMobile
    ? MOBILE_FULL_VIEWPORT_PAGES.has(currentPageName)
    : DESKTOP_FULL_HEIGHT_PAGES.has(currentPageName);
  const bottomNavScrollEnabled =
    isMobile &&
    !isFullscreen &&
    !usesFullViewportShell &&
    !showMobileMenu &&
    !searchOverlayOpen &&
    !showMobileUserMenu &&
    shouldHideBottomNavOnScroll(currentPageName);
  const bottomNavVisible = useBottomNavScrollVisibility(bottomNavScrollEnabled);

  useEffect(() => {
    setIsOpen(false);
    document.documentElement.dataset.p38Shell = isMobile ? 'mobile' : 'desktop';
  }, [isMobile]);

  useEffect(() => {
    loadUser();
    
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
    
  }, []);

  const loadUser = async () => {
    if (isCachedUserSessionFresh()) {
      const cached = getCachedUserSession();
      if (cached?.user) {
        setCurrentUser(cached.user);
        if (cached.perfilDeAcesso) setPerfilDeAcesso(cached.perfilDeAcesso);
      }
      setIsLoadingUser(false);
      return;
    }

    try {
      const user = await p38.auth.me();
      if (user) {
        let perfil = null;
        if (user.perfil_acesso_id) {
          try {
            const perfis = await base44.entities.PerfilDeAcesso.filter({ id: user.perfil_acesso_id });
            perfil = perfis?.[0] || null;
          } catch (e) {
            console.warn('Perfil de acesso não encontrado:', e);
          }
        }
        setCurrentUser(user);
        setPerfilDeAcesso(perfil);
        setCachedUserSession(user, perfil);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      const cached = getCachedUserSession();
      if (cached?.user) {
        setCurrentUser(cached.user);
        if (cached.perfilDeAcesso) setPerfilDeAcesso(cached.perfilDeAcesso);
      } else if (
        isSupabaseAuthEnabled() &&
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login'
      ) {
        // Sem sessão Supabase → login (não mostrar "Erro de Conexão" genérico).
        try {
          base44.auth.redirectToLogin(window.location.href);
        } catch {
          window.location.href = '/login';
        }
      } else {
        setLoadError(error);
      }
    } finally {
      setIsLoadingUser(false);
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleProfileSwitch = async (newProfile) => {
    try {
      // Para admins: trocar perfil simula permissões — usa perfil_acesso_id se disponível
      await base44.auth.updateMe({ perfil: newProfile });
      window.location.reload();
    } catch (error) {
      console.error("Erro ao trocar perfil:", error);
    }
  };

  const toggleSubmenu = React.useCallback((menuName) => {
    setExpandedMenus(prev => {
      const newState = { ...prev };
      newState[menuName] = !newState[menuName];
      return newState;
    });
  }, []);

  // ── Quarter Master Logic: monta menu baseado em permissões resolvidas ──────
  const menuItems = React.useMemo(() => {
   if (!currentUser) return [];
   return buildMenuItems(currentUser, perfilDeAcesso);
  }, [currentUser, perfilDeAcesso]);

  const showConfiguracoesLink = React.useMemo(
    () => podeAcessarConfiguracoes(currentUser, perfilDeAcesso),
    [currentUser, perfilDeAcesso]
  );

  const allSearchableItems = React.useMemo(() => {
   const items = [];
   menuItems.forEach(item => {
     if (item.page) items.push({ name: item.name, page: item.page, icon: item.icon, parent: null });
     if (item.submenu) {
       item.submenu.forEach(sub => {
         items.push({ name: sub.name, page: sub.page, icon: item.icon, parent: item.name });
       });
     }
   });
   return items;
  }, [menuItems]);

  const openSearchOverlay = React.useCallback(() => {
    armGlobalSearchOpenGuard();
    setSearchOverlayOpen(true);
    setShowMobileMenu(false);
  }, []);

  const closeSearchOverlay = React.useCallback(() => {
    setSearchOverlayOpen(false);
  }, []);

  useEffect(() => {
    registerOpenSearchOverlaySync(() => {
      flushSync(() => {
        setSearchOverlayOpen(true);
        setShowMobileMenu(false);
      });
    });
    return () => registerOpenSearchOverlaySync(null);
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (shouldOpenGlobalSearchFromKeyboard(e)) {
        e.preventDefault();
        setSearchOverlayOpen((open) => !open);
        setShowMobileMenu(false);
        return;
      }
      if (!isMobile && shouldOpenDesktopSidebarFromKeyboard(e)) {
        e.preventDefault();
        setSearchOverlayOpen(false);
        setIsOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOverlayOpen(false);
      }
    };
    document.addEventListener('keydown', down, true);

    const handleGlobalSearch = () => {
      openSearchOverlay();
    };
    window.addEventListener('open-global-search', handleGlobalSearch);

    return () => {
      document.removeEventListener('keydown', down, true);
      window.removeEventListener('open-global-search', handleGlobalSearch);
    };
  }, [openSearchOverlay, isMobile]);

  useEffect(() => {
    if (!showDesktopUserPanel) return;

    const handleClickOutside = (event) => {
      if (!event.target.closest('[data-desktop-user-panel]')) {
        setShowDesktopUserPanel(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDesktopUserPanel]);

  const handleMouseEnter = React.useCallback(() => {
    setIsOpen(true);
  }, []);

  const handleMouseLeave = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  const closeDesktopSidebar = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleMobileMenuToggle = () => {
    setIsOpen(!isOpen);
  };

  const closeMobileMenu = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  const isPageActive = (item) => {
    if (item.page) {
      return currentPageName === item.page;
    }
    if (item.submenu) {
      return item.submenu.some(subItem => currentPageName === subItem.page);
    }
    return false;
  };

  if (isLoadingUser) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-border border-t-foreground rounded-full animate-spin" />
      </div>
    );
  }

  if (loadError) {
    const errMsg = String(loadError?.message || '');
    const isConfigError =
      /base44 indispon|supabase não configurado|VITE_SUPABASE|P38_SUPABASE_NOT_CONFIGURED/i.test(errMsg);
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 font-din-1451 p38-app">
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-full mb-4">
          <WifiOff className="w-8 h-8 text-red-500 dark:text-red-400" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          {isConfigError ? 'Configuração em falta' : 'Erro de Conexão'}
        </h2>
        <p className="text-muted-foreground text-center mb-6 max-w-md">
          {isConfigError
            ? 'O servidor não está configurado para ligar ao Supabase. Verifique NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY (ou VITE_SUPABASE_*) no deploy.'
            : 'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.'}
        </p>
        <Button onClick={() => window.location.reload()}>
          Tentar Novamente
        </Button>
      </div>
    );
  }

  const searchOverlay = SearchOverlayComponent ? (
    <SearchOverlayComponent
      open={searchOverlayOpen}
      onClose={closeSearchOverlay}
      isMobile={isMobile}
      isDark={darkMode}
      searchableItems={allSearchableItems}
      onNavigate={() => {
        closeSearchOverlay();
        setIsOpen(false);
      }}
    />
  ) : null;

  const financeGateActive = isFinanceiroProtectedPage(currentPageName);
  const pageContent = financeGateActive ? (
    <FinanceiroAccessGuard>{children}</FinanceiroAccessGuard>
  ) : (
    children
  );

  if (isFullscreen) {
    const fullscreenShell = cn(
      'p38-fullscreen-shell overflow-hidden bg-white dark:bg-background p38-app flex flex-col min-h-0',
      forceLandscape ? 'flex-1' : 'h-[100dvh] max-h-[100dvh]',
    );
    const fullscreenBody = (
      <>
        <div className={fullscreenShell}>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{pageContent}</div>
        </div>
        {searchOverlay}
      </>
    );
    return (
      <div className={darkMode ? 'dark' : ''}>
        {forceLandscape ? (
          <div className="p38-orientation-rotated-stage">{fullscreenBody}</div>
        ) : (
          fullscreenBody
        )}
      </div>
    );
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className={forceLandscape ? 'p38-orientation-rotated-stage' : undefined}>
      <FontScaleInitializer />
      <div
        className={`font-din-1451 p38-app bg-background ${
          isMobile
            ? `relative flex flex-col min-h-0 overflow-hidden p38-app-shell-compact ${
                forceLandscape ? 'flex-1' : 'h-[100dvh] max-h-[100dvh]'
              }`
            : 'min-h-screen flex'
        }`}
      >


        {/* Sidebar Desktop */}
        {!isMobile && !showMobileMenu && (
          <div
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              height: '100%',
              width: isOpen ? '300px' : '64px',
              zIndex: 40,
              transition: 'width 0.22s ease-out',
            }}
          >
            <Suspense fallback={<div className="h-full w-full bg-background" aria-hidden />}>
              <GlacialSidebar
                isOpen={isOpen}
                menuItems={menuItems}
                currentPageName={currentPageName}
                isMobile={false}
                currentUser={currentUser}
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
                searchableItems={allSearchableItems}
                onSearchCollapsedActivate={openSearchOverlay}
                showConfiguracoesLink={showConfiguracoesLink}
                onRequestClose={closeDesktopSidebar}
                searchOverlayOpen={searchOverlayOpen}
              />
            </Suspense>
          </div>
        )}

        <div 
          data-p38-overlay-sidebar={useDesktopOverlaySidebar ? 'true' : undefined}
          className={`flex-1 transition-[margin] duration-200 ease-out ${
            isMobile 
              ? usesFullViewportShell
                ? 'ml-0 flex flex-1 min-h-0 flex-col overflow-hidden'
                : 'ml-0 flex min-h-0 flex-col overflow-y-auto overscroll-y-contain p38-stage-panel-scroll p38-layout-mobile-scroll-pad touch-pan-y'
              : (useDesktopOverlaySidebar ? 'ml-[64px]' : (isOpen ? 'ml-[300px]' : 'ml-[64px]'))
          } ${usesFullViewportShell && !isMobile ? 'flex h-screen max-h-screen flex-col overflow-hidden' : ''}`}
          style={{
            willChange: 'margin',
            paddingTop: isMobile
              ? (forceLandscape ? '0.75rem' : `calc(3rem + env(safe-area-inset-top))`)
              : undefined,
            // O bottom nav mobile é `docked` (já ocupa espaço no flex).
            // Na Home basta a folga visual; reservar novamente os 68px criava uma faixa vazia.
            paddingBottom:
              isMobile && !usesFullViewportShell && currentPageName === 'Home'
                ? '1.5rem'
                : undefined,
          }}
        >
          {usesFullViewportShell ? (
            <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <LayoutOutlet>{pageContent}</LayoutOutlet>
            </div>
          ) : (
            <div className="p-4 md:p-6 tablet-landscape:p-7 overflow-x-hidden max-w-full">
              <LayoutOutlet>{pageContent}</LayoutOutlet>
            </div>
          )}
        </div>
        {isMobile && !isFullscreen && (
          <GlacialBottomNav
            onMenuClick={() => setShowMobileMenu(true)}
            onProfileClick={() => setShowMobileUserMenu(true)}
            currentPageName={currentPageName}
            visible={bottomNavVisible}
            docked
            skipSafeArea={forceLandscape}
          />
        )}
        {!isFullscreen && showMobileMenu && (
          <Suspense fallback={null}>
            <MobileFunctionSelector
              isOpen={showMobileMenu}
              onClose={() => setShowMobileMenu(false)}
              menuItems={menuItems}
              currentUser={currentUser}
              searchableItems={allSearchableItems}
            />
          </Suspense>
        )}
        {!isFullscreen && (
          <MobileUserMenu
            darkMode={darkMode}
            toggleDarkMode={toggleDarkMode}
            externalOpen={showMobileUserMenu}
            onExternalClose={() => setShowMobileUserMenu(false)}
            showConfiguracoesLink={showConfiguracoesLink}
            sessionUser={currentUser}
          />
        )}
      </div>
      {showPinSetup && (
        <Suspense fallback={null}>
          <PinSetupDialog
            isOpen={showPinSetup}
            onClose={() => { setShowPinSetup(false); loadUser(); }}
            user={currentUser}
          />
        </Suspense>
      )}
      {searchOverlay}
      </div>
    </div>
  );
}