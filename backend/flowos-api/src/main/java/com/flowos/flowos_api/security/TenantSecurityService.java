    package com.flowos.flowos_api.security;

    import com.flowos.flowos_api.entity.User;
    import com.flowos.flowos_api.repository.UserRepository;
    import org.springframework.security.access.AccessDeniedException;
    import org.springframework.security.core.Authentication;
    import org.springframework.security.core.context.SecurityContextHolder;
    import org.springframework.stereotype.Service;

    @Service
    public class TenantSecurityService {

        private final UserRepository userRepository;

        public TenantSecurityService(UserRepository userRepository) {
            this.userRepository = userRepository;
        }

        public User getAuthenticatedUser() {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
                throw new AccessDeniedException("Authentication required");
            }
            String email = auth.getName();
            return userRepository.findByEmail(email)
                    .orElseThrow(() -> new AccessDeniedException("Authenticated user not found"));
        }

        public void verifyCompanyAccess(Long requestedCompanyId) {
            User user = getAuthenticatedUser();

            // Single-company relation: user.getCompany().getId()
            // If you support multi-company memberships, check user.getCompanies().stream()...
            Long userCompanyId = user.getCompany() != null ? user.getCompany().getId() : null;

            if (userCompanyId == null || !userCompanyId.equals(requestedCompanyId)) {
                throw new AccessDeniedException("Access denied for companyId: " + requestedCompanyId);
            }
        }
    }