ink
            to="/about"
            className="mobile-menu-link"
            onClick={() => setMenuOpen(false)}
          >
            About us
          </Link>

          <div className="mobile-menu-section-label">Help & information</div>
          <Link to="/terms" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Terms of use</Link>
          <Link to="/privacy" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Privacy policy</Link>

          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="mobile-menu-link"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                to="/dashboard/profile"
                className="mobile-menu-link"
                onClick={() => setMenuOpen(false)}
              >
                My profile
              </Link>
              {isSeller && (
                <>
                  <Link
                    to="/dashboard/sales"
                    className="mobile-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    Incoming orders
                  </Link>
                  <Link
                    to="/dashboard/store"
                    className="mobile-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    My store
                  </Link>
                </>
              )}
              {canBuy && (
                <Link
                  to="/dashboard/orders"
                  className="mobile-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {isSeller ? "My purchases" : "My orders"}
                </Link>
              )}
              {isBuyer && (
                <Link
                  to="/become-seller"
                  className="mobile-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Sell on Lumora
                </Link>
              )}
              <button
                type="button"
                className="mobile-logout"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="mobile-auth-actions">
              <Link
                to="/auth/login"
                className="mobile-login-button"
                state={{ from: location }}
                onClick={() => setMenuOpen(false)}
              >
                Log in
              </Link>
              <Link
                to="/auth/signup"
                className="mobile-signup-button"
                state={{ from: location }}
                onClick={() => setMenuOpen(false)}
              >
                Create account
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}